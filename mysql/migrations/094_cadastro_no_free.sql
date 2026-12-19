-- Cadastro novo entra no Free (tarefa 282).
--
-- Decisão do titular em 19/12/2026: conta nova nasce no Free, com o mesmo
-- acesso do modo convidado, e quem já usa o Lyra Journey continua nele.

-- Conta que já existe e ainda não tem assinatura registrada receberia o plano
-- de base no próximo acesso. Ela fica no Lyra Journey, como as outras.
INSERT INTO user_subscriptions
  (id, user_id, plan_id, status, billing_interval, source, starts_at,
   current_period_start, current_period_end, metadata)
SELECT UUID(), u.id, care.id, 'active', 'monthly', 'migration_094_free',
       UTC_TIMESTAMP(), UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 30 DAY,
       JSON_OBJECT('motivo', 'Conta anterior ao Free mantém o Lyra Journey')
  FROM users u
  JOIN subscription_plans care ON care.plan_key = 'care'
 WHERE NOT EXISTS (
   SELECT 1 FROM user_subscriptions s
    WHERE s.user_id = u.id
      AND s.status = 'active'
      AND (s.ended_at IS NULL OR s.ended_at > UTC_TIMESTAMP())
 );

INSERT INTO subscription_audit_events
  (id, subscription_id, user_id, actor_user_id, event_type, source, payload)
SELECT UUID(), s.id, s.user_id, NULL, 'subscription_assigned',
       'migration_094_free',
       JSON_OBJECT('plan_key', 'care',
                   'motivo', 'Conta anterior ao Free mantém o Lyra Journey')
  FROM user_subscriptions s
 WHERE s.source = 'migration_094_free'
   AND NOT EXISTS (
     SELECT 1 FROM subscription_audit_events e
      WHERE e.subscription_id = s.id AND e.source = 'migration_094_free'
   );

-- O Free libera só o perfil; a leitura gratuita do signo é pública. A
-- administração pode abrir outros recursos na matriz de planos.
UPDATE plan_entitlements pe
  JOIN subscription_plans p ON p.id = pe.plan_id
  JOIN plan_features f ON f.id = pe.feature_id
   SET pe.enabled = (f.feature_key = 'profile_management')
 WHERE p.plan_key = 'free';

UPDATE subscription_plans
   SET is_active = TRUE, is_public = TRUE
 WHERE plan_key = 'free';

-- O texto só muda se ainda for o original.
UPDATE subscription_plans
   SET description = 'Monte o seu perfil e faça a leitura gratuita do seu signo. Os mapas, os vínculos e as conversas com a Lyra abrem com o Lyra Journey.'
 WHERE plan_key = 'free'
   AND description = 'Comece com seu perfil, leituras védicas e conversas com a Lyra. Consulte abaixo os recursos e limites incluídos no plano gratuito.';
