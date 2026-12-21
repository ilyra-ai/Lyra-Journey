import { describe, expect, it } from 'vitest';

import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';
import { queryRows } from '@/lib/mysql/pool';

import { chamar, cookieJar } from '../../../tests/integration/http';

import * as trocaDeSenha from './account/password/route';
import * as login from './auth/login/route';
import * as register from './auth/register/route';

// IP próprio deste arquivo, como na troca de e-mail.
const ORIGEM = { 'x-forwarded-for': '203.0.113.37' };
const SENHA = 'Senha-Atual-2026';
const NOVA = 'Senha-Nova-2026';

describe('PATCH /api/account/password (tarefa 350)', () => {
  const email = `senha-${Date.now()}@teste.lyra.local`;

  it('exige sessão', async () => {
    const resposta = await chamar(trocaDeSenha.PATCH, {
      method: 'PATCH',
      body: { currentPassword: SENHA, newPassword: NOVA },
      usuario: null,
    });
    expect(resposta.status).toBe(401);
  });

  it('valida, confirma a senha atual, troca e encerra as outras sessões', async () => {
    const cadastro = await chamar(register.POST, {
      method: 'POST',
      body: { email, password: SENHA, firstName: 'Senha', acceptTerms: true },
      headers: ORIGEM,
      usuario: null,
    });
    expect(cadastro.status).toBe(200);
    const id = (cadastro.json as { session: { user: { id: string } } }).session
      .user.id;

    for (const body of [
      { currentPassword: SENHA, newPassword: 'curta' },
      { currentPassword: '', newPassword: NOVA },
      { currentPassword: SENHA, newPassword: SENHA },
    ]) {
      const resposta = await chamar(trocaDeSenha.PATCH, {
        method: 'PATCH',
        body,
      });
      expect(resposta.status).toBe(400);
    }
    const errada = await chamar(trocaDeSenha.PATCH, {
      method: 'PATCH',
      body: { currentPassword: 'outra-senha-123', newPassword: NOVA },
    });
    expect(errada.status).toBe(403);

    const versaoAntes = (
      await queryRows<{ v: number }>(
        'SELECT session_version AS v FROM users WHERE id = ?',
        [id]
      )
    )[0].v;
    const trocada = await chamar(trocaDeSenha.PATCH, {
      method: 'PATCH',
      body: { currentPassword: SENHA, newPassword: NOVA },
    });
    expect(trocada).toMatchObject({ status: 200, json: { ok: true } });
    const versaoDepois = (
      await queryRows<{ v: number }>(
        'SELECT session_version AS v FROM users WHERE id = ?',
        [id]
      )
    )[0].v;
    expect(versaoDepois).toBe(versaoAntes + 1);
    // Esta sessão continua: o cookie novo traz a versão nova.
    const token = cookieJar.get(SESSION_COOKIE_NAME);
    expect((await verifySessionToken(token ?? ''))?.sessionVersion).toBe(
      versaoDepois
    );

    const antiga = await chamar(login.POST, {
      method: 'POST',
      body: { email, password: SENHA },
      headers: ORIGEM,
      usuario: null,
    });
    expect(antiga.status).toBe(401);
    const nova = await chamar(login.POST, {
      method: 'POST',
      body: { email, password: NOVA },
      headers: ORIGEM,
      usuario: null,
    });
    expect(nova.status).toBe(200);
  });
});
