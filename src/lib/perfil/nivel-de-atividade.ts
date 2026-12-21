import { executeStatement, queryRows } from '@/lib/mysql/pool';

/**
 * Nível de atividade do perfil (tarefa 348): calculado pelo app conforme a
 * pessoa usa a Lyra, sem edição. Conta os dias distintos dos últimos 30 em
 * que ela abriu a leitura do dia (dias_com_a_lyra) ou conversou com a Lyra
 * (ia_uso). Só datas: nenhum conteúdo nem dado de saúde.
 */
export const JANELA_DO_NIVEL_EM_DIAS = 30;

/** Faixas de dias ativos em 30 para os níveis 1 a 5. */
export function nivelPelosDias(diasAtivos: number) {
  if (diasAtivos >= 22) return 5;
  if (diasAtivos >= 15) return 4;
  if (diasAtivos >= 9) return 3;
  if (diasAtivos >= 4) return 2;
  return 1;
}

export async function diasAtivosRecentes(userId: string) {
  const [linha] = await queryRows<{ dias: number }>(
    `SELECT COUNT(*) AS dias FROM (
       SELECT dia FROM dias_com_a_lyra
        WHERE user_id = ? AND dia >= CURDATE() - INTERVAL ? DAY
       UNION
       SELECT DATE(created_at) FROM ia_uso
        WHERE user_id = ? AND created_at >= CURDATE() - INTERVAL ? DAY
          AND resultado <> 'falhou'
     ) dias_ativos`,
    [userId, JANELA_DO_NIVEL_EM_DIAS, userId, JANELA_DO_NIVEL_EM_DIAS]
  );
  return Number(linha?.dias ?? 0);
}

/** Recalcula e grava o nível; devolve o valor gravado. */
export async function recalcularNivelDeAtividade(userId: string) {
  const nivel = nivelPelosDias(await diasAtivosRecentes(userId));
  await executeStatement(
    'UPDATE profiles SET activity_level = ? WHERE id = ? AND (activity_level IS NULL OR activity_level <> ?)',
    [nivel, userId, nivel]
  );
  return nivel;
}
