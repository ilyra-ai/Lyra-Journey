import { HORIZONTES, type Horizonte } from './teatro';

/**
 * Períodos do calendário do Meu Futuro (tarefa 326). Cada horizonte aceita
 * uma história por período: o mês, o trimestre, o semestre, o ano ou o bloco
 * de três anos (2025 a 2027, 2028 a 2030…). O período vira no primeiro dia,
 * à meia-noite de Brasília (UTC-3, sem horário de verão desde 2019).
 */
export interface PeriodoDoFuturo {
  horizonte: Horizonte;
  /** Chave gravada no banco: 2026-12, 2026-T4, 2026-S2, 2026, 2025-2027. */
  chave: string;
  /** Como o período aparece na tela. */
  rotulo: string;
  inicio: Date;
  /** Início do período seguinte: quando a próxima história libera. */
  fim: Date;
}

const FUSO_DE_BRASILIA_EM_HORAS = 3;

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

/** Ano e mês (0 a 11) do instante em Brasília. */
function anoEMes(agora: Date) {
  const local = new Date(
    agora.getTime() - FUSO_DE_BRASILIA_EM_HORAS * 60 * 60 * 1000
  );
  return { ano: local.getUTCFullYear(), mes: local.getUTCMonth() };
}

/** Meia-noite de Brasília do primeiro dia do mês contado desde o ano 0. */
function inicioDoMes(mesesDesdeOAnoZero: number) {
  const ano = Math.floor(mesesDesdeOAnoZero / 12);
  const mes = mesesDesdeOAnoZero - ano * 12;
  return new Date(Date.UTC(ano, mes, 1, FUSO_DE_BRASILIA_EM_HORAS));
}

export function periodoDoFuturo(
  horizonte: Horizonte,
  agora = new Date()
): PeriodoDoFuturo {
  const { meses } = HORIZONTES[horizonte];
  const { ano, mes } = anoEMes(agora);
  const primeiro = Math.floor((ano * 12 + mes) / meses) * meses;
  const anoInicial = Math.floor(primeiro / 12);
  const mesInicial = primeiro - anoInicial * 12;
  const [chave, rotulo] =
    horizonte === '1m'
      ? [
          `${anoInicial}-${String(mesInicial + 1).padStart(2, '0')}`,
          `${MESES[mesInicial]} de ${anoInicial}`,
        ]
      : horizonte === '3m'
        ? [
            `${anoInicial}-T${mesInicial / 3 + 1}`,
            `${mesInicial / 3 + 1}º trimestre de ${anoInicial}`,
          ]
        : horizonte === '6m'
          ? [
              `${anoInicial}-S${mesInicial / 6 + 1}`,
              `${mesInicial / 6 + 1}º semestre de ${anoInicial}`,
            ]
          : horizonte === '1a'
            ? [String(anoInicial), String(anoInicial)]
            : [
                `${anoInicial}-${anoInicial + 2}`,
                `${anoInicial} a ${anoInicial + 2}`,
              ];
  return {
    horizonte,
    chave,
    rotulo,
    inicio: inicioDoMes(primeiro),
    fim: inicioDoMes(primeiro + meses),
  };
}
