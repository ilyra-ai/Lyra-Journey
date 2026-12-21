import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { recalcularNivelDeAtividade } from '@/lib/perfil/nivel-de-atividade';

import { calcularSequencia, type SequenciaDeDias } from './sequencia';

export async function listarDiasComALyra(userId: string): Promise<string[]> {
  const linhas = await queryRows<{ dia: string }>(
    "SELECT DATE_FORMAT(dia,'%Y-%m-%d') AS dia FROM dias_com_a_lyra WHERE user_id = ? ORDER BY dia",
    [userId]
  );
  return linhas.map((linha) => linha.dia);
}

/** `hoje` vem do servidor, no fuso do perfil; repetir no dia não duplica. */
export async function registrarDiaComALyra(
  userId: string,
  hoje: string
): Promise<SequenciaDeDias> {
  await executeStatement(
    'INSERT INTO dias_com_a_lyra (user_id, dia) VALUES (?, ?) ON DUPLICATE KEY UPDATE user_id = user_id',
    [userId, hoje]
  );
  // O nível de atividade do perfil acompanha o uso (tarefa 348).
  await recalcularNivelDeAtividade(userId);
  return calcularSequencia(await listarDiasComALyra(userId), hoje);
}
