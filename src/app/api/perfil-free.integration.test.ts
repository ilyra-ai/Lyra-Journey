import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import * as conversas from '@/app/api/chat/conversas/route';
import * as descanso from '@/app/api/descanso/route';
import * as foco from '@/app/api/foco/route';
import * as futuros from '@/app/api/futuros/route';
import * as ocidental from '@/app/api/astrologia/ocidental/route';
import * as painel from '@/app/api/astrologia/painel/route';
import * as resumo from '@/app/api/account/subscription/route';
import * as semana from '@/app/api/semana/route';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { appBloqueadoNoPlano, isPlanFeatureEnabled } from '@/lib/plans/access';
import {
  type AccountSubscriptionSummary,
  PLAN_FEATURE_KEYS,
} from '@/types/subscription';

import { chamar } from '../../../tests/integration/http';
import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../tests/integration/fixtures';

/** Perfil Free (tarefa 282): o mesmo acesso do modo convidado. */
describe('perfil Free', () => {
  let livre: UsuarioDeTeste;
  let assinante: UsuarioDeTeste;

  beforeAll(async () => {
    livre = await criarUsuario('patient', 'Livre', null);
    assinante = await criarUsuario('patient', 'Assinante');
  });
  afterAll(async () => {
    for (const { id } of [livre, assinante])
      await executeStatement('DELETE FROM users WHERE id = ?', [id]);
  });

  it('conta sem assinatura entra no Free, com só o perfil aberto', async () => {
    const r = await chamar(resumo.GET, { usuario: livre });
    const dados = r.json as AccountSubscriptionSummary;
    expect(r.status, r.texto).toBe(200);
    expect(dados.plan).toMatchObject({
      key: 'free',
      name: 'Free',
      isActive: true,
      isPublic: true,
    });
    expect(appBloqueadoNoPlano(dados)).toBe(true);
    expect(
      PLAN_FEATURE_KEYS.filter((recurso) =>
        isPlanFeatureEnabled(dados, recurso)
      )
    ).toEqual(['profile_management']);
  });

  const ROTAS = {
    painel: painel.GET,
    ocidental: ocidental.GET,
    semana: semana.GET,
    conversas: conversas.GET,
  };
  it.each(Object.entries(ROTAS))(
    'o servidor recusa o Free em %s',
    async (_nome, rota) => {
      const r = await chamar(rota, { usuario: livre });
      expect(r.status, r.texto).toBe(403);
    }
  );

  it('recusa também foco, descanso e Meu Futuro', async () => {
    for (const rota of [foco.GET, descanso.GET])
      expect((await chamar(rota, { usuario: livre })).status).toBe(403);
    const r = await chamar(futuros.POST, {
      method: 'POST',
      usuario: livre,
      body: {},
    });
    expect([400, 403]).toContain(r.status);
  });

  it('quem já tinha o Lyra Journey continua nele, sem mudança', async () => {
    const r = await chamar(resumo.GET, { usuario: assinante });
    const dados = r.json as AccountSubscriptionSummary;
    expect(dados.plan.key).toBe('care');
    expect(appBloqueadoNoPlano(dados)).toBe(false);
    const linhas = await queryRows<{ total: number }>(
      'SELECT COUNT(*) total FROM user_subscriptions WHERE user_id = ?',
      [assinante.id]
    );
    expect(Number(linhas[0].total)).toBe(1);
  });
});
