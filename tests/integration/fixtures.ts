import { randomUUID } from 'node:crypto';

import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { ensureUserSubscription } from '@/lib/plans/service';
import type { AppSession } from '@/types/app-session';
import type { PlanKey } from '@/types/subscription';

export interface UsuarioDeTeste {
  id: string;
  email: string;
  role: string;
  session: AppSession;
}

/**
 * Cria uma conta real (users + profiles) no banco de teste e devolve a sessão
 * equivalente à que o login emitiria. O hash não corresponde a nenhuma senha:
 * os testes de integração usam a sessão diretamente.
 *
 * O plano é o Lyra Journey, porque a maioria dos testes exercita o app
 * aberto. Com `null`, a conta fica sem assinatura e recebe o plano de base
 * (Free) no primeiro acesso, como no app.
 */
export async function criarUsuario(
  role: 'patient' | 'admin' = 'patient',
  nome = 'Pessoa',
  plano: PlanKey | null = role === 'patient' ? 'care' : null
): Promise<UsuarioDeTeste> {
  const id = randomUUID();
  const email = `${role}-${id.slice(0, 8)}@teste.lyra.local`;
  await executeStatement(
    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
    [id, email, '$2b$12$hashinvalidohashinvalidohashinvalidohashinvalidoxxxx']
  );
  await executeStatement(
    `INSERT INTO profiles (id, first_name, last_name, email, onboarding_completed, role)
     VALUES (?, ?, 'Teste', ?, TRUE, ?)`,
    [id, nome, email, role]
  );
  if (plano) await ensureUserSubscription(id, plano, 'auth_register');
  return {
    id,
    email,
    role,
    session: {
      user: {
        id,
        email,
        role,
        // Igual ao perfil inserido acima (onboarding_completed = TRUE).
        onboarding_completed: true,
        // Conta nova ainda não escolheu o tema (migração 086).
        tema_preferido: null,
        user_metadata: {
          first_name: nome,
          last_name: 'Teste',
          full_name: `${nome} Teste`,
        },
      },
    },
  };
}

/** Troca o plano da assinatura ativa; o cadastro do app nasce no Free. */
export async function mudarPlanoNoTeste(userId: string, plano: PlanKey) {
  await executeStatement(
    `UPDATE user_subscriptions s
       JOIN subscription_plans p ON p.plan_key = ?
        SET s.plan_id = p.id
      WHERE s.user_id = ? AND s.status = 'active'`,
    [plano, userId]
  );
}

export async function contar(
  sql: string,
  params: readonly unknown[] = []
): Promise<number> {
  const linhas = await queryRows<{ total: number }>(sql, params);
  return Number(linhas[0]?.total ?? 0);
}

/**
 * Configuração global de Agendamentos (tarefa 134). O padrão do produto é
 * desativado para usuários; testes de direitos do plano da agenda ligam o
 * recurso como pré-condição e restauram o padrão ao terminar.
 */
export async function definirAgendamentosParaUsuarios(ativo: boolean) {
  await executeStatement(
    "UPDATE platform_feature_switches SET enabled=?,version=version+1 WHERE switch_key='agendamentos_usuarios'",
    [ativo]
  );
}

/**
 * Fixa um direito da matriz de planos para o teste e devolve a função que
 * restaura o valor anterior. Testes do mecanismo de cota e de recurso
 * declaram o limite que testam, sem depender da matriz que a administração
 * edita (desde a tarefa 224, Free e Meta partem do mesmo acesso do Care).
 */
export async function definirDireito(
  plano: string,
  recurso: string,
  valores: {
    enabled: boolean;
    quota?: number | null;
    reset?: string | null;
  }
): Promise<() => Promise<void>> {
  const [anterior] = await queryRows<{
    enabled: number;
    quota_value: number | null;
    reset_interval: string | null;
  }>(
    `SELECT pe.enabled, pe.quota_value, pe.reset_interval
       FROM plan_entitlements pe
       JOIN plan_features f ON f.id = pe.feature_id
       JOIN subscription_plans p ON p.id = pe.plan_id
      WHERE p.plan_key = ? AND f.feature_key = ?`,
    [plano, recurso]
  );
  if (!anterior) {
    throw new Error(`Direito ausente na matriz: ${plano}/${recurso}`);
  }
  const gravar = (
    enabled: boolean,
    quota: number | null,
    reset: string | null
  ) =>
    executeStatement(
      `UPDATE plan_entitlements pe
         JOIN plan_features f ON f.id = pe.feature_id
         JOIN subscription_plans p ON p.id = pe.plan_id
          SET pe.enabled = ?, pe.quota_value = ?, pe.reset_interval = ?
        WHERE p.plan_key = ? AND f.feature_key = ?`,
      [enabled, quota, reset, plano, recurso]
    );
  await gravar(
    valores.enabled,
    valores.quota === undefined ? anterior.quota_value : valores.quota,
    valores.reset === undefined ? anterior.reset_interval : valores.reset
  );
  return async () => {
    await gravar(
      Boolean(anterior.enabled),
      anterior.quota_value,
      anterior.reset_interval
    );
  };
}

/**
 * Reativa um plano desativado (Free ou Meta, tarefa 225) só durante o teste,
 * para exercitar regras de cobrança que dependem de dois planos comerciais.
 * Devolve a função que restaura o estado anterior.
 */
export async function reativarPlanoNoTeste(
  plano: string
): Promise<() => Promise<void>> {
  const [anterior] = await queryRows<{ is_active: number; is_public: number }>(
    'SELECT is_active, is_public FROM subscription_plans WHERE plan_key = ?',
    [plano]
  );
  if (!anterior) throw new Error(`Plano ausente: ${plano}`);
  await executeStatement(
    'UPDATE subscription_plans SET is_active = TRUE, is_public = TRUE WHERE plan_key = ?',
    [plano]
  );
  return async () => {
    await executeStatement(
      'UPDATE subscription_plans SET is_active = ?, is_public = ? WHERE plan_key = ?',
      [Boolean(anterior.is_active), Boolean(anterior.is_public), plano]
    );
  };
}
