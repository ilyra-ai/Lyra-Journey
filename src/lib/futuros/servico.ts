import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import { carregarNatalDoTitular } from '@/lib/astrology/persistencia-natal';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { criarNotificacao } from '@/lib/notificacoes/servico';
import { cifrar, decifrar } from '@/lib/security/cifra';

import { periodoDoFuturo } from './periodos';
import {
  esquemaDoTeatro,
  HORIZONTES,
  type Horizonte,
  LISTA_DE_HORIZONTES,
  MENSAGEM_DO_TEMA,
  montarTeatro,
  type PremissasDoTeatro,
  temaSensivel,
  type TeatroDosFuturos,
} from './teatro';

/**
 * Histórias do Meu Futuro guardadas (tarefa 326). Cada horizonte aceita uma
 * história por período do calendário: a mensal vira todo mês, a trimestral a
 * cada trimestre, e assim por diante. Premissas e histórias ficam cifradas;
 * só a própria pessoa as lê (e na exportação LGPD que ela mesma pede).
 */
export interface HistoriaDoFuturo {
  id: string;
  horizonte: Horizonte;
  periodo: string;
  criadaEm: string;
  premissas: PremissasDoTeatro;
  teatro: TeatroDosFuturos;
}

/** O período de agora em cada horizonte e a história dele, se já existe. */
export interface PeriodoAtual {
  rotulo: string;
  /** Quando começa o próximo período (ISO 8601). */
  proximoEm: string;
  historiaId: string | null;
}

export interface HistoriasDaPessoa {
  historias: HistoriaDoFuturo[];
  periodos: Record<Horizonte, PeriodoAtual>;
}

const conteudoSchema = z.object({
  premissas: esquemaDoTeatro,
  rotulo: z.string(),
  teatro: z.custom<TeatroDosFuturos>(
    (valor) =>
      typeof valor === 'object' &&
      valor !== null &&
      Array.isArray((valor as TeatroDosFuturos).ramos)
  ),
});

const finalidade = (userId: string, id: string) =>
  `historia-do-futuro:${userId}:${id}`;

/** Histórias da própria pessoa, da mais recente para a mais antiga. */
export async function listarHistorias(
  userId: string
): Promise<(HistoriaDoFuturo & { rotulo: string })[]> {
  const linhas = await queryRows<{
    id: string;
    horizonte: Horizonte;
    periodo: string;
    dados_cifrados: string;
    criada_em: string;
  }>(
    `SELECT id, horizonte, periodo, dados_cifrados, criada_em
       FROM historias_do_futuro WHERE user_id = ?
      ORDER BY criada_em DESC, id`,
    [userId]
  );
  return linhas.flatMap((linha) => {
    const texto = decifrar(linha.dados_cifrados, finalidade(userId, linha.id));
    if (texto === null) return [];
    const lido = conteudoSchema.safeParse(JSON.parse(texto));
    if (!lido.success) return [];
    return [
      {
        id: linha.id,
        horizonte: linha.horizonte,
        periodo: linha.periodo,
        // O MySQL guarda em UTC (sem fuso no texto): vira ISO 8601 com Z.
        criadaEm: `${linha.criada_em.replace(' ', 'T')}Z`,
        ...lido.data,
      },
    ];
  });
}

export async function lerHistorias(
  userId: string,
  agora = new Date()
): Promise<HistoriasDaPessoa> {
  const historias = await listarHistorias(userId);
  const periodos = Object.fromEntries(
    LISTA_DE_HORIZONTES.map((horizonte) => {
      const periodo = periodoDoFuturo(horizonte, agora);
      const desta = historias.find(
        (historia) =>
          historia.horizonte === horizonte && historia.periodo === periodo.chave
      );
      return [
        horizonte,
        {
          rotulo: periodo.rotulo,
          proximoEm: periodo.fim.toISOString(),
          historiaId: desta?.id ?? null,
        },
      ];
    })
  ) as Record<Horizonte, PeriodoAtual>;
  return { historias, periodos };
}

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

/** Cria a história do período de agora, se o horizonte ainda não tem uma. */
export async function criarHistoria(
  userId: string,
  premissas: PremissasDoTeatro,
  agora = new Date()
): Promise<HistoriasDaPessoa & { criada: string }> {
  const tema = temaSensivel(premissas);
  if (tema) throw new HttpError(MENSAGEM_DO_TEMA[tema], 422);
  const periodo = periodoDoFuturo(premissas.horizonte, agora);
  const recusa = () =>
    new HttpError(
      `A sua história ${HORIZONTES[premissas.horizonte].nome.toLowerCase()} de ${periodo.rotulo} já foi criada. A próxima libera em ${DATA.format(periodo.fim)}.`,
      409
    );
  const [existente] = await queryRows<{ id: string }>(
    `SELECT id FROM historias_do_futuro
      WHERE user_id = ? AND horizonte = ? AND periodo = ?`,
    [userId, premissas.horizonte, periodo.chave]
  );
  if (existente) throw recusa();
  const { mapa } = await carregarNatalDoTitular(userId);
  const teatro = montarTeatro(premissas, { dasha: mapa?.dasha ?? null }, agora);
  const id = randomUUID();
  try {
    await executeStatement(
      `INSERT INTO historias_do_futuro
         (id, user_id, horizonte, periodo, dados_cifrados, criada_em)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        premissas.horizonte,
        periodo.chave,
        cifrar(
          JSON.stringify({ premissas, rotulo: periodo.rotulo, teatro }),
          finalidade(userId, id)
        ),
        agora,
      ]
    );
  } catch (erro) {
    // Dois envios ao mesmo tempo: o índice único segura a segunda história.
    if ((erro as { code?: string }).code === 'ER_DUP_ENTRY') throw recusa();
    throw erro;
  }
  return { ...(await lerHistorias(userId, agora)), criada: id };
}

/**
 * Avisa no sino quando um período novo começa num horizonte em que a pessoa
 * já tinha história (tarefa 326). A chave por horizonte e período evita
 * repetir o aviso; quem nunca usou o horizonte não recebe nada.
 */
export async function avisarPeriodosNovos(userId: string, agora = new Date()) {
  const usados = await queryRows<{ horizonte: Horizonte; periodo: string }>(
    `SELECT DISTINCT horizonte, periodo FROM historias_do_futuro
      WHERE user_id = ?`,
    [userId]
  );
  for (const horizonte of LISTA_DE_HORIZONTES) {
    const doHorizonte = usados.filter((item) => item.horizonte === horizonte);
    if (!doHorizonte.length) continue;
    const periodo = periodoDoFuturo(horizonte, agora);
    if (doHorizonte.some((item) => item.periodo === periodo.chave)) continue;
    const nome = HORIZONTES[horizonte].nome.toLowerCase();
    await criarNotificacao(
      {
        userId,
        tipo: 'futuro_periodo',
        titulo: `Meu Futuro: começou ${periodo.rotulo}`,
        corpo: `O período mudou. Você já pode criar a sua nova história ${nome}.`,
        link: '/futuros',
        chave: `futuro:${horizonte}:${periodo.chave}`,
      },
      agora
    );
  }
}
