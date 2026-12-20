import { carregarPainelDoTitular } from '@/lib/astrology/persistencia-painel';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows } from '@/lib/mysql/pool';

import { cartaPorId, type Carta } from './baralho';
import { cartaDoDia } from './carta-do-dia';

export interface CartaGuardada extends Carta {
  /** Dia em que a carta saiu, no fuso do perfil. */
  dia: string;
}

export interface CartasDaPessoa {
  hoje: CartaGuardada | null;
  colecao: CartaGuardada[];
}

/** Cartas da própria pessoa, da mais recente para a mais antiga. */
export async function listarCartas(userId: string): Promise<CartaGuardada[]> {
  const linhas = await queryRows<{ carta: string; dia: string }>(
    `SELECT carta, DATE_FORMAT(dia,'%Y-%m-%d') AS dia
       FROM cartas_guardadas WHERE user_id = ?
      ORDER BY created_at DESC, carta`,
    [userId]
  );
  return linhas.flatMap((linha) => {
    const carta = cartaPorId(linha.carta);
    return carta ? [{ ...carta, dia: linha.dia }] : [];
  });
}

async function cartaDeHoje(userId: string): Promise<CartaGuardada | null> {
  const saiu = cartaDoDia(await carregarPainelDoTitular(userId));
  return saiu ? { ...saiu.carta, dia: saiu.dia } : null;
}

export async function lerCartas(userId: string): Promise<CartasDaPessoa> {
  const [hoje, colecao] = await Promise.all([
    cartaDeHoje(userId),
    listarCartas(userId),
  ]);
  return { hoje, colecao };
}

/** Só a carta de hoje pode ser guardada, e é o servidor que diz qual é. */
export async function guardarCartaDeHoje(
  userId: string
): Promise<CartasDaPessoa> {
  const hoje = await cartaDeHoje(userId);
  if (!hoje)
    throw new HttpError('Ainda não há carta do dia para guardar.', 409);
  await executeStatement(
    `INSERT INTO cartas_guardadas (user_id, carta, dia) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE user_id = user_id`,
    [userId, hoje.id, hoje.dia]
  );
  return { hoje, colecao: await listarCartas(userId) };
}

export async function retirarCarta(userId: string, carta: string) {
  const { affectedRows } = await executeStatement(
    'DELETE FROM cartas_guardadas WHERE user_id = ? AND carta = ?',
    [userId, carta]
  );
  if (!affectedRows)
    throw new HttpError('Esta carta não está na sua coleção.', 404);
}
