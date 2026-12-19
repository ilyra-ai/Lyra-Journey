import { calcularMapaNatal, type MapaNatal } from '@/lib/astrology/mapa-natal';
import {
  lerPerfilAstrologico,
  mapaDoPerfil,
} from '@/lib/astrology/perfil-astrologico';
import { cidadePorId } from '@/lib/geo/cidades';
import type { IdDoVinculo } from '@/lib/lyra/vinculos-familiares';

import { cruzarMapas, type ResultadoDoCruzamento } from './cruzamento';
import type { DadosDoParente } from './dados-do-parente';

/**
 * Mapa natal do parente, só para o cruzamento (tarefa 257): nunca vai para a
 * tela nem para o banco. Sem a cidade, a hora não tem fuso para ser lida, e
 * o mapa sai com a hora desconhecida (sem Lua e sem Ascendente no
 * cruzamento). Sem a data, não há mapa.
 */
export function mapaDoParente(
  dados: DadosDoParente,
  agora = new Date()
): MapaNatal | null {
  if (!dados.data) return null;
  const cidade = dados.cidadeId === null ? null : cidadePorId(dados.cidadeId);
  return calcularMapaNatal(
    cidade
      ? {
          data: dados.data,
          hora: dados.hora,
          latitude: cidade.latitude,
          longitude: cidade.longitude,
          fuso: cidade.fuso,
        }
      : {
          data: dados.data,
          hora: null,
          latitude: 0,
          longitude: 0,
          fuso: 'UTC',
        },
    agora
  );
}

export type SituacaoDoCruzamento =
  | { estado: 'pronto'; resultado: ResultadoDoCruzamento }
  | { estado: 'falta-data-do-parente' }
  | { estado: 'falta-mapa-do-titular' };

/** Cruza o mapa do titular com o do parente, se os dois existirem. */
export async function cruzamentoDoTitular(
  userId: string,
  vinculoId: IdDoVinculo,
  dados: DadosDoParente | null,
  agora = new Date()
): Promise<SituacaoDoCruzamento> {
  const doParente = dados ? mapaDoParente(dados, agora) : null;
  if (!doParente) return { estado: 'falta-data-do-parente' };
  const doTitular = mapaDoPerfil(await lerPerfilAstrologico(userId), agora);
  if (!doTitular) return { estado: 'falta-mapa-do-titular' };
  return {
    estado: 'pronto',
    resultado: cruzarMapas(doTitular, doParente, vinculoId),
  };
}
