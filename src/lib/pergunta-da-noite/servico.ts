import { z } from 'zod';

import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { cifrar, decifrar } from '@/lib/security/cifra';

import {
  indicaRisco,
  lerRespostaDaNoite,
  MENSAGEM_DE_APOIO,
  type LeituraDaManha,
} from './leitura';
import {
  LIMITE_DA_RESPOSTA,
  momentoDaPergunta,
  perguntaDaNoite,
} from './perguntas';

const NOITE = z.iso.date('Data inválida.');

export const respostaSchema = z
  .object({
    noite: NOITE,
    resposta: z
      .string()
      .trim()
      .min(1, 'Escreva a sua resposta.')
      .max(
        LIMITE_DA_RESPOSTA,
        `Use até ${LIMITE_DA_RESPOSTA} caracteres na resposta.`
      ),
  })
  .strict();

const conteudoSchema = z
  .object({ pergunta: z.string(), resposta: z.string() })
  .strict();

export interface NoiteGuardada {
  noite: string;
  pergunta: string;
  resposta: string;
}

export interface EstadoDaPergunta {
  periodo: 'noite' | 'dia';
  noite: string;
  pergunta: string;
  resposta: string | null;
  /** De dia, a leitura da resposta da noite que passou. */
  leitura: LeituraDaManha | null;
  /** De noite, o apoio aparece na hora, sem esperar a manhã. */
  apoio: string | null;
  anteriores: NoiteGuardada[];
}

const finalidade = (userId: string, noite: string) =>
  `pergunta-da-noite:${userId}:${noite}`;

/** Respostas da própria pessoa, da mais recente para a mais antiga. */
export async function listarNoites(userId: string): Promise<NoiteGuardada[]> {
  const linhas = await queryRows<{ noite: string; dados_cifrados: string }>(
    `SELECT DATE_FORMAT(noite,'%Y-%m-%d') AS noite, dados_cifrados
       FROM perguntas_da_noite WHERE user_id = ? ORDER BY noite DESC`,
    [userId]
  );
  return linhas.flatMap(({ noite, dados_cifrados }) => {
    const texto = decifrar(dados_cifrados, finalidade(userId, noite));
    if (texto === null) return [];
    const lido = conteudoSchema.safeParse(JSON.parse(texto));
    return lido.success ? [{ noite, ...lido.data }] : [];
  });
}

export async function lerPerguntaDaNoite(
  userId: string,
  agora = new Date()
): Promise<EstadoDaPergunta | null> {
  const painel = await carregarPainelDoTitular(userId, agora);
  if (!painel.fuso) return null;
  const { periodo, noite } = momentoDaPergunta(agora, painel.fuso);
  const noites = await listarNoites(userId);
  const desta = noites.find((item) => item.noite === noite) ?? null;
  return {
    periodo,
    noite,
    pergunta: desta?.pergunta ?? perguntaDaNoite(noite),
    resposta: desta?.resposta ?? null,
    leitura:
      periodo === 'dia' && desta
        ? lerRespostaDaNoite(desta.resposta, painel.dias[0])
        : null,
    apoio:
      periodo === 'noite' && desta && indicaRisco(desta.resposta)
        ? MENSAGEM_DE_APOIO
        : null,
    anteriores: noites.filter((item) => item.noite !== noite),
  };
}

/** Só a noite de agora aceita resposta; gravar de novo troca a anterior. */
export async function responderPergunta(
  userId: string,
  entrada: z.infer<typeof respostaSchema>,
  agora = new Date()
): Promise<EstadoDaPergunta> {
  const estado = await lerPerguntaDaNoite(userId, agora);
  if (!estado)
    throw new HttpError('Informe a sua cidade no perfil para responder.', 409);
  if (estado.periodo !== 'noite' || estado.noite !== entrada.noite)
    throw new HttpError(
      'Esta noite já terminou. A próxima pergunta chega às 18h.',
      409
    );
  const dados = cifrar(
    JSON.stringify({ pergunta: estado.pergunta, resposta: entrada.resposta }),
    finalidade(userId, estado.noite)
  );
  await executeStatement(
    `INSERT INTO perguntas_da_noite (user_id, noite, dados_cifrados)
     VALUES (?, ?, ?) AS nova
     ON DUPLICATE KEY UPDATE dados_cifrados = nova.dados_cifrados`,
    [userId, estado.noite, dados]
  );
  return (await lerPerguntaDaNoite(userId, agora))!;
}

export async function apagarNoite(userId: string, noite: string | null) {
  const data = NOITE.safeParse(noite);
  if (!data.success) throw new HttpError('Informe a noite a apagar.', 400);
  const { affectedRows } = await executeStatement(
    'DELETE FROM perguntas_da_noite WHERE user_id = ? AND noite = ?',
    [userId, data.data]
  );
  if (!affectedRows)
    throw new HttpError('Não há resposta desta noite para apagar.', 404);
  return lerPerguntaDaNoite(userId);
}
