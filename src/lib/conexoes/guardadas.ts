import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import { cidadePorId } from '@/lib/geo/cidades';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { cifrar, decifrar } from '@/lib/security/cifra';

import { esquemaDoNascimento, esquemaDaOutraPessoa } from './sinastria';

/**
 * Comparações da Alma Gêmea guardadas (tarefa 285): a pessoa revê a leitura
 * quantas vezes quiser, sem digitar de novo. Guarda só o que foi informado;
 * a leitura é recalculada ao abrir. Como nos parentes, são dados de
 * terceiros: ficam inteiros cifrados, com a chave amarrada ao titular e à
 * comparação, e nenhuma tela ou rota administrativa os lê.
 */

const conteudoSchema = z
  .object({
    outra: esquemaDaOutraPessoa,
    titular: esquemaDoNascimento.nullable(),
  })
  .strict();

export type ConteudoGuardado = z.infer<typeof conteudoSchema>;

export const MAXIMO_DE_COMPARACOES = 30;

interface Linha {
  id: string;
  dados_cifrados: string;
  updated_at: Date | string;
}

const finalidade = (userId: string, id: string) => `alma-gemea:${userId}:${id}`;

function abrir(linha: Linha, userId: string): ConteudoGuardado | null {
  const texto = decifrar(linha.dados_cifrados, finalidade(userId, linha.id));
  if (texto === null) return null;
  try {
    const lido = conteudoSchema.safeParse(JSON.parse(texto));
    return lido.success ? lido.data : null;
  } catch {
    return null;
  }
}

function nascimentoNaTela(n: z.infer<typeof esquemaDoNascimento>) {
  const cidade = n.cidadeId ? cidadePorId(n.cidadeId) : null;
  return {
    data: n.data,
    hora: n.hora ?? null,
    cidade: cidade ? { id: cidade.id, rotulo: cidade.rotulo } : null,
    ...(n.ocorrencia ? { ocorrencia: n.ocorrencia } : {}),
  };
}

function paraTela(linha: Linha, conteudo: ConteudoGuardado) {
  return {
    id: linha.id,
    apelido: conteudo.outra.apelido ?? '',
    outra: nascimentoNaTela(conteudo.outra),
    titular: conteudo.titular ? nascimentoNaTela(conteudo.titular) : null,
    atualizadaEm: linha.updated_at,
  };
}

export type ComparacaoGuardada = ReturnType<typeof paraTela>;

/** Comparações do próprio titular, da mais recente à mais antiga. */
export async function listarComparacoes(
  userId: string
): Promise<ComparacaoGuardada[]> {
  const linhas = await queryRows<Linha>(
    `SELECT id, dados_cifrados, updated_at FROM almas_gemeas_do_titular
      WHERE user_id = ? ORDER BY updated_at DESC, id`,
    [userId]
  );
  return linhas.flatMap((linha) => {
    const conteudo = abrir(linha, userId);
    return conteudo ? [paraTela(linha, conteudo)] : [];
  });
}

export async function lerComparacao(
  userId: string,
  id: string
): Promise<ConteudoGuardado | null> {
  const [linha] = await queryRows<Linha>(
    `SELECT id, dados_cifrados, updated_at FROM almas_gemeas_do_titular
      WHERE id = ? AND user_id = ? LIMIT 1`,
    [id, userId]
  );
  return linha ? abrir(linha, userId) : null;
}

/**
 * Guarda a comparação e devolve o id. Com `id`, atualiza a existente; sem
 * ele, reaproveita a que tiver os mesmos dados da outra pessoa, para não
 * repetir quem já está na lista.
 */
export async function guardarComparacao(
  userId: string,
  conteudo: ConteudoGuardado,
  id?: string
): Promise<string> {
  const normalizado = conteudoSchema.parse(conteudo);
  const guardadas = await listarComparacoes(userId);
  const mesma = guardadas.find((item) =>
    id
      ? item.id === id
      : item.apelido === (normalizado.outra.apelido ?? '') &&
        item.outra.data === normalizado.outra.data &&
        item.outra.hora === (normalizado.outra.hora ?? null) &&
        (item.outra.cidade?.id ?? null) === (normalizado.outra.cidadeId ?? null)
  );
  if (id && !mesma) throw new HttpError('Comparação não encontrada.', 404);
  if (!mesma && guardadas.length >= MAXIMO_DE_COMPARACOES) {
    throw new HttpError(
      `Você já guardou ${MAXIMO_DE_COMPARACOES} pessoas. Apague uma para incluir outra.`,
      409
    );
  }
  const destino = mesma?.id ?? randomUUID();
  const cifrado = cifrar(
    JSON.stringify(normalizado),
    finalidade(userId, destino)
  );
  if (mesma) {
    await executeStatement(
      `UPDATE almas_gemeas_do_titular
          SET dados_cifrados = ?, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND user_id = ?`,
      [cifrado, destino, userId]
    );
  } else {
    await executeStatement(
      `INSERT INTO almas_gemeas_do_titular (id, user_id, dados_cifrados)
       VALUES (?, ?, ?)`,
      [destino, userId, cifrado]
    );
  }
  return destino;
}

export async function apagarComparacao(userId: string, id: string) {
  await executeStatement(
    'DELETE FROM almas_gemeas_do_titular WHERE id = ? AND user_id = ?',
    [id, userId]
  );
}
