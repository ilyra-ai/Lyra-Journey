import { diaVedicoDoPerfil, mapaDoPerfil } from './perfil-astrologico';
import type { PerfilAstrologico } from './perfil-astrologico';
import { diaParaJson, mapaParaJson } from './serializacao';
import { dataLocal, localParaUtc } from './tempo';
import { lerMapaComoLyra } from '@/lib/lyra/leitura-do-mapa';
import { LocalSemNascerDoSolError } from './panchang';
import { planetasExternos } from './painel-vedico';
import { mapaNatalNaData, type MapaNatal } from './mapa-natal';

/** Composição de apresentação: reutiliza integralmente os motores existentes. */
export function montarPainelCelestial(
  perfil: PerfilAstrologico,
  agora = new Date(),
  baseNatal: MapaNatal | null = mapaDoPerfil(perfil, agora)
) {
  const local = perfil.localDoDia;
  const mapa = baseNatal;
  const hoje = local ? dataLocal(agora, local.fuso) : null;
  // Domingo é o primeiro dia da semana; negativo é dia que já passou.
  const passados = hoje ? new Date(`${hoje}T12:00:00Z`).getUTCDay() : 0;
  const calculados =
    hoje && local
      ? Array.from({ length: passados + 7 }, (_, posicao) => {
          const indice = posicao - passados;
          const calendario = new Date(`${hoje}T12:00:00Z`);
          calendario.setUTCDate(calendario.getUTCDate() + indice);
          const data = calendario.toISOString().slice(0, 10);
          const referencia =
            indice === 0 ? agora : localParaUtc(data, '12:00', local.fuso);
          const natal = mapa ? mapaNatalNaData(mapa, referencia) : null;
          try {
            const dia = diaVedicoDoPerfil(perfil, natal, data);
            return {
              data,
              dia: dia ? diaParaJson(dia) : null,
              leitura: natal ? lerMapaComoLyra(natal) : null,
              erro: null,
            };
          } catch (erro) {
            if (!(erro instanceof LocalSemNascerDoSolError)) throw erro;
            return {
              data,
              dia: null,
              leitura: natal ? lerMapaComoLyra(natal) : null,
              erro: erro.message,
            };
          }
        })
      : [];
  return {
    hoje,
    fuso: local?.fuso ?? null,
    faltando: perfil.faltando,
    mapa: mapa ? mapaParaJson(mapa) : null,
    /** Urano, Netuno e Plutão, para a roda védica (tarefa 307). */
    externos: mapa ? planetasExternos(mapa) : [],
    leitura: mapa ? lerMapaComoLyra(mapa) : null,
    /** Hoje e os próximos seis dias. */
    dias: calculados.slice(passados),
    /** Do domingo desta semana até ontem (tarefa 260). */
    diasAnteriores: calculados.slice(0, passados),
    sul: (local?.latitude ?? 0) < 0,
  };
}

export type PainelCelestial = ReturnType<typeof montarPainelCelestial>;
