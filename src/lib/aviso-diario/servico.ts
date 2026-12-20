import { createHash } from 'node:crypto';
import { z } from 'zod';

import { lerPerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows, withTransaction } from '@/lib/mysql/pool';
import { registrarErroInterno } from '@/lib/observability/log-seguro';
import { contaTemRecurso } from '@/lib/plans/service';
import { cifrar, decifrar } from '@/lib/security/cifra';

import { diaDoAviso, proximoAviso, type AgendaDoAviso } from './agenda';
import { mensagemDoDia } from './mensagem';
import { acordarAparelho, chavePublicaDoPush, enderecoPermitido } from './push';

const LIMITE_DE_APARELHOS = 10;

export const avisoSchema = z
  .object({
    ativo: z.boolean(),
    hora: z
      .string()
      .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Informe um horário válido.'),
    /** Endereço de envio deste aparelho, dado pelo navegador. */
    endereco: z
      .string()
      .max(2048)
      .refine(enderecoPermitido, 'Este navegador não é aceito para avisos.')
      .optional(),
  })
  .strict();

export interface EstadoDoAviso {
  ativo: boolean;
  hora: string;
  /** Dia do próximo aviso (AAAA-MM-DD), quando ligado. */
  proximo: string | null;
  hoje: string;
  aparelhos: number;
  chavePublica: string;
}

interface LinhaDoAviso {
  user_id: string;
  ativo: number;
  hora: string;
  definida_em: string;
  ultimo_dia: string | null;
}

const COLUNAS = `user_id, ativo, hora,
  DATE_FORMAT(definida_em, '%Y-%m-%dT%H:%i:%s.%fZ') AS definida_em,
  DATE_FORMAT(ultimo_dia, '%Y-%m-%d') AS ultimo_dia`;

const agendaDaLinha = (linha: LinhaDoAviso): AgendaDoAviso => ({
  hora: linha.hora,
  definidaEm: new Date(linha.definida_em),
  ultimoDia: linha.ultimo_dia,
});
const resumo = (endereco: string) =>
  createHash('sha256').update(endereco).digest('hex');
const finalidade = (userId: string) => `aviso-diario:${userId}`;
const fusoDaPessoa = async (userId: string) =>
  (await lerPerfilAstrologico(userId)).localDoDia?.fuso ?? null;

/** `null` sem cidade no perfil: não há fuso nem trânsito do dia. */
export async function lerAviso(
  userId: string,
  agora = new Date()
): Promise<EstadoDoAviso | null> {
  const fuso = await fusoDaPessoa(userId);
  if (!fuso) return null;
  const [linha] = await queryRows<LinhaDoAviso>(
    `SELECT ${COLUNAS} FROM avisos_diarios WHERE user_id = ?`,
    [userId]
  );
  const [{ total }] = await queryRows<{ total: number }>(
    'SELECT COUNT(*) AS total FROM avisos_aparelhos WHERE user_id = ?',
    [userId]
  );
  const ativo = Boolean(linha?.ativo);
  return {
    ativo,
    hora: linha?.hora ?? '08:00',
    proximo: ativo ? proximoAviso(agendaDaLinha(linha), fuso, agora) : null,
    hoje: new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(agora),
    aparelhos: Number(total),
    chavePublica: await chavePublicaDoPush(),
  };
}

export async function salvarAviso(
  userId: string,
  entrada: z.infer<typeof avisoSchema>,
  agora = new Date()
) {
  if (entrada.ativo && !(await fusoDaPessoa(userId)))
    throw new HttpError(
      'Informe a sua cidade no perfil para ligar o aviso.',
      409
    );
  await withTransaction(async (c) => {
    // A hora só recomeça a contar quando muda ou quando o aviso é religado.
    await executeStatement(
      `INSERT INTO avisos_diarios (user_id, ativo, hora, definida_em)
       VALUES (?, ?, ?, ?) AS novo
       ON DUPLICATE KEY UPDATE
         definida_em = IF(avisos_diarios.hora <> novo.hora
           OR avisos_diarios.ativo <> novo.ativo,
           novo.definida_em, avisos_diarios.definida_em),
         ativo = novo.ativo, hora = novo.hora`,
      [userId, entrada.ativo, entrada.hora, agora],
      c
    );
    if (!entrada.ativo) {
      // Desligar apaga os endereços: nada fica guardado sem uso.
      await executeStatement(
        'DELETE FROM avisos_aparelhos WHERE user_id = ?',
        [userId],
        c
      );
      return;
    }
    if (entrada.endereco)
      // O mesmo navegador com outra conta passa a ser só da conta atual.
      await executeStatement(
        `INSERT INTO avisos_aparelhos
           (endereco_hash, user_id, endereco_cifrado, created_at)
         VALUES (?, ?, ?, ?) AS novo
         ON DUPLICATE KEY UPDATE user_id = novo.user_id,
           endereco_cifrado = novo.endereco_cifrado,
           created_at = novo.created_at`,
        [
          resumo(entrada.endereco),
          userId,
          cifrar(entrada.endereco, finalidade(userId)),
          agora,
        ],
        c
      );
    const aparelhos = await queryRows<{ endereco_hash: string }>(
      `SELECT endereco_hash FROM avisos_aparelhos WHERE user_id = ?
        ORDER BY created_at DESC, endereco_hash`,
      [userId],
      c
    );
    if (!aparelhos.length)
      throw new HttpError('Ligue o aviso no aparelho que vai recebê-lo.', 400);
    for (const antigo of aparelhos.slice(LIMITE_DE_APARELHOS))
      await executeStatement(
        'DELETE FROM avisos_aparelhos WHERE endereco_hash = ?',
        [antigo.endereco_hash],
        c
      );
  });
  return lerAviso(userId, agora);
}

/** Texto que o aparelho busca ao ser acordado. */
export async function lerMensagemDoAviso(userId: string, agora = new Date()) {
  return mensagemDoDia(await carregarPainelDoTitular(userId, agora), agora);
}

async function avisarPessoa(linha: LinhaDoAviso, agora: Date) {
  const userId = linha.user_id;
  const fuso = await fusoDaPessoa(userId);
  const dia = fuso && diaDoAviso(agendaDaLinha(linha), fuso, agora);
  if (!dia || !(await contaTemRecurso(userId, 'vedic_insights'))) return 0;
  // Reserva o dia antes de enviar: outra instância, ou um reinício, não
  // repete. Uma falha de rede perde o aviso de hoje em vez de insistir.
  const { affectedRows } = await executeStatement(
    `UPDATE avisos_diarios SET ultimo_dia = ?
      WHERE user_id = ? AND ativo = TRUE AND hora = ?
        AND (ultimo_dia IS NULL OR ultimo_dia < ?)`,
    [dia, userId, linha.hora, dia]
  );
  if (!affectedRows) return 0;
  const aparelhos = await queryRows<{
    endereco_hash: string;
    endereco_cifrado: string;
  }>(
    'SELECT endereco_hash, endereco_cifrado FROM avisos_aparelhos WHERE user_id = ?',
    [userId]
  );
  let enviados = 0;
  for (const aparelho of aparelhos) {
    const endereco = decifrar(aparelho.endereco_cifrado, finalidade(userId));
    const resultado = endereco
      ? await acordarAparelho(endereco, agora)
      : 'encerrado';
    if (resultado === 'enviado') enviados++;
    if (resultado === 'encerrado')
      await executeStatement(
        'DELETE FROM avisos_aparelhos WHERE endereco_hash = ? AND user_id = ?',
        [aparelho.endereco_hash, userId]
      );
  }
  return enviados;
}

/** Uma passada do agendador. Devolve quantos aparelhos foram acordados. */
export async function enviarAvisosDoDia(agora = new Date()) {
  const linhas = await queryRows<LinhaDoAviso>(
    `SELECT ${COLUNAS} FROM avisos_diarios
      WHERE ativo = TRUE
        AND (ultimo_dia IS NULL OR ultimo_dia <= DATE(?))`,
    [agora]
  );
  let enviados = 0;
  for (const linha of linhas) {
    try {
      enviados += await avisarPessoa(linha, agora);
    } catch (erro) {
      // A falha de uma pessoa não cala as outras.
      registrarErroInterno('aviso-diario', erro);
    }
  }
  return enviados;
}
