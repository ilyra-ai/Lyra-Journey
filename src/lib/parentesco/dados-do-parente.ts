import { z } from 'zod';

import { cidadePorId } from '@/lib/geo/cidades';
import type { IdDoVinculo } from '@/lib/lyra/vinculos-familiares';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { cifrar, decifrar } from '@/lib/security/cifra';

/**
 * Dados de nascimento de um parente, informados pelo titular (tarefa 257).
 *
 * Todos os campos são opcionais. Não são dados sensíveis, mas são de
 * terceiros, então ficam inteiros cifrados no banco (AES-256-GCM). A
 * finalidade da cifra inclui o titular e o vínculo: a chave muda por titular
 * e um valor copiado para outra conta ou outro vínculo não abre. Só o próprio
 * titular lê estes dados, pela rota do Parentesco; nenhuma tela ou rota
 * administrativa consulta a tabela, e eles não vão para os modelos de IA.
 */

export const dadosDoParenteSchema = z
  .object({
    nome: z.string().trim().max(120).nullable(),
    data: z.iso.date().nullable(),
    hora: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida; use HH:mm.')
      .nullable(),
    cidadeId: z.number().int().positive().nullable(),
  })
  .strict();

export type DadosDoParente = z.infer<typeof dadosDoParenteSchema>;

export interface DadosDoParenteNaTela extends DadosDoParente {
  /** Nome da cidade, vindo da base de cidades (nunca do navegador). */
  cidade: { id: number; rotulo: string } | null;
}

function finalidade(userId: string, vinculoId: IdDoVinculo) {
  return `parente:${userId}:${vinculoId}`;
}

function vazio(dados: DadosDoParente) {
  return !dados.nome && !dados.data && !dados.hora && dados.cidadeId === null;
}

/** Normaliza: texto vazio vira null e a data não pode ser futura. */
export function normalizarDados(
  dados: DadosDoParente,
  hoje = new Date().toISOString().slice(0, 10)
): DadosDoParente {
  const nome = dados.nome?.replace(/\s+/g, ' ').trim() || null;
  if (dados.data && (dados.data > hoje || dados.data < '1900-01-01')) {
    throw new RangeError(
      'A data de nascimento precisa estar entre 1900 e hoje.'
    );
  }
  if (dados.cidadeId !== null && !cidadePorId(dados.cidadeId)) {
    throw new RangeError('Cidade não encontrada na base de cidades.');
  }
  return { ...dados, nome };
}

function paraTela(dados: DadosDoParente): DadosDoParenteNaTela {
  const cidade = dados.cidadeId === null ? null : cidadePorId(dados.cidadeId);
  return {
    ...dados,
    cidade: cidade ? { id: cidade.id, rotulo: cidade.rotulo } : null,
  };
}

function abrir(
  valor: string,
  userId: string,
  vinculoId: IdDoVinculo
): DadosDoParente | null {
  const texto = decifrar(valor, finalidade(userId, vinculoId));
  if (texto === null) return null;
  try {
    const lido = dadosDoParenteSchema.safeParse(JSON.parse(texto));
    return lido.success ? lido.data : null;
  } catch {
    return null;
  }
}

/** Dados do parente do próprio titular, ou null se ainda não informados. */
export async function lerDadosDoParente(
  userId: string,
  vinculoId: IdDoVinculo
): Promise<DadosDoParenteNaTela | null> {
  const [linha] = await queryRows<{ dados_cifrados: string }>(
    `SELECT dados_cifrados FROM parentes_do_titular
      WHERE user_id = ? AND vinculo_id = ? LIMIT 1`,
    [userId, vinculoId]
  );
  if (!linha) return null;
  const dados = abrir(linha.dados_cifrados, userId, vinculoId);
  return dados ? paraTela(dados) : null;
}

/** Vínculos com dados informados, para marcar os cartões. */
export async function vinculosComDados(userId: string): Promise<string[]> {
  const linhas = await queryRows<{ vinculo_id: string }>(
    'SELECT vinculo_id FROM parentes_do_titular WHERE user_id = ?',
    [userId]
  );
  return linhas.map((linha) => linha.vinculo_id);
}

/**
 * Grava os dados cifrados; com todos os campos vazios, apaga o registro.
 * Devolve o que ficou guardado.
 */
export async function salvarDadosDoParente(
  userId: string,
  vinculoId: IdDoVinculo,
  dados: DadosDoParente
): Promise<DadosDoParenteNaTela | null> {
  const normalizados = normalizarDados(dados);
  if (vazio(normalizados)) {
    await apagarDadosDoParente(userId, vinculoId);
    return null;
  }
  const cifrado = cifrar(
    JSON.stringify(normalizados),
    finalidade(userId, vinculoId)
  );
  await executeStatement(
    `INSERT INTO parentes_do_titular (user_id, vinculo_id, dados_cifrados)
     VALUES (?, ?, ?)
     AS novo ON DUPLICATE KEY UPDATE dados_cifrados = novo.dados_cifrados`,
    [userId, vinculoId, cifrado]
  );
  return paraTela(normalizados);
}

export async function apagarDadosDoParente(
  userId: string,
  vinculoId: IdDoVinculo
) {
  await executeStatement(
    'DELETE FROM parentes_do_titular WHERE user_id = ? AND vinculo_id = ?',
    [userId, vinculoId]
  );
}

/** Todos os parentes do titular, abertos, para a portabilidade (LGPD). */
export async function exportarDadosDosParentes(userId: string) {
  const linhas = await queryRows<{
    vinculo_id: string;
    dados_cifrados: string;
    updated_at: Date | string;
  }>(
    `SELECT vinculo_id, dados_cifrados, updated_at FROM parentes_do_titular
      WHERE user_id = ? ORDER BY vinculo_id`,
    [userId]
  );
  return linhas.map((linha) => {
    const dados = abrir(
      linha.dados_cifrados,
      userId,
      linha.vinculo_id as IdDoVinculo
    );
    return {
      vinculo_id: linha.vinculo_id,
      dados: dados ? paraTela(dados) : null,
      updated_at: linha.updated_at,
    };
  });
}
