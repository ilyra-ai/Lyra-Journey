import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import {
  creditarCompra,
  criarPedidoDeCompra,
  exigirTokensDisponiveis,
  gravarUsoEDebitarTokens,
  situacaoDosTokens,
} from '@/lib/tokens/servico';

import { GET as GET_DA_CONTA } from './account/tokens/route';
import { POST as AJUSTAR } from './admin/tokens/ajustes/route';
import { GET as INDICADORES } from './admin/tokens/indicadores/route';
import {
  DELETE as APAGAR,
  PUT as EDITAR,
} from './admin/tokens/pacotes/[id]/route';
import { POST as CRIAR_PACOTE } from './admin/tokens/pacotes/route';
import { GET as PAINEL, PATCH as LIMITE } from './admin/tokens/route';

/**
 * Tokens da Lyra (tarefa 389). Um plano só de teste, com limite pequeno,
 * isola os planos comerciais dos outros testes.
 */
const PLANO = randomUUID();
const CHAVE = `tokens_${PLANO.slice(0, 8)}`;
let pessoa: UsuarioDeTeste;
let admin: UsuarioDeTeste;

async function resposta(tokens: number, rotulo = 'chat') {
  await gravarUsoEDebitarTokens({
    titular: pessoa.id,
    rotulo,
    provedor: 'Provedor de teste tokens',
    modelo: 'modelo-teste-tokens',
    local: false,
    resultado: 'ok',
    uso: { entrada: tokens / 2, saida: tokens / 2, raciocinio: null },
    milissegundos: 10,
  });
}

beforeAll(async () => {
  await executeStatement(
    `INSERT INTO subscription_plans
       (id, plan_key, name, tagline, description, display_order, is_active, is_public, tokens_mensais)
     VALUES (?, ?, 'Plano de teste dos tokens', '-', '-', 999, TRUE, FALSE, 1000)`,
    [PLANO, CHAVE]
  );
  pessoa = await criarUsuario();
  admin = await criarUsuario('admin');
  await executeStatement(
    "UPDATE user_subscriptions SET plan_id = ? WHERE user_id = ? AND status = 'active'",
    [PLANO, pessoa.id]
  );
});

afterAll(async () => {
  await executeStatement(
    "DELETE FROM ia_uso WHERE provedor = 'Provedor de teste tokens'"
  );
  await executeStatement('DELETE FROM user_subscriptions WHERE plan_id = ?', [
    PLANO,
  ]);
  await executeStatement('DELETE FROM subscription_plans WHERE id = ?', [
    PLANO,
  ]);
  await executeStatement("DELETE FROM tokens_pacotes WHERE nome LIKE 'Teste%'");
});

describe('tokens da Lyra (tarefa 389)', () => {
  it('limite do plano: bloqueia ao acabar e libera com saldo comprado', async () => {
    await resposta(600);
    // Com a chave da própria pessoa o motor da Lyra não é usado.
    await resposta(5000, 'chat-byok');
    let situacao = await situacaoDosTokens(pessoa.id, 'patient');
    expect(situacao).toMatchObject({
      limiteDoPlano: 1000,
      usadosNoMes: 600,
      restanteDoPlano: 400,
      saldoComprado: 0,
      disponivel: true,
    });
    await exigirTokensDisponiveis(pessoa.session);

    await resposta(600);
    situacao = await situacaoDosTokens(pessoa.id, 'patient');
    expect(situacao).toMatchObject({ restanteDoPlano: 0, disponivel: false });
    const erro = await exigirTokensDisponiveis(pessoa.session).catch(
      (e: unknown) => e
    );
    expect(erro).toBeInstanceOf(HttpError);
    expect((erro as HttpError).statusCode).toBe(402);

    // Administrador credita 1000 tokens: volta a ter tokens disponíveis.
    const ajuste = await chamar(AJUSTAR, {
      usuario: admin,
      method: 'POST',
      body: { email: pessoa.email, tokens: 1000, motivo: 'Cortesia de teste' },
    });
    expect(ajuste.status).toBe(200);
    expect(ajuste.json).toMatchObject({ saldo: 1000 });
    await exigirTokensDisponiveis(pessoa.session);

    // A próxima resposta passa do limite: debita só o que excedeu.
    await resposta(300);
    situacao = await situacaoDosTokens(pessoa.id, 'patient');
    expect(situacao.saldoComprado).toBe(700);
    const extrato = await queryRows<{ tipo: string; tokens: number }>(
      'SELECT tipo, tokens FROM tokens_movimentos WHERE user_id = ? ORDER BY id',
      [pessoa.id]
    );
    expect(extrato).toEqual([
      { tipo: 'ajuste', tokens: 1000 },
      { tipo: 'consumo', tokens: -300 },
    ]);
  });

  it('o débito manual não deixa o saldo negativo', async () => {
    const r = await chamar(AJUSTAR, {
      usuario: admin,
      method: 'POST',
      body: { email: pessoa.email, tokens: -999_999, motivo: 'Débito alto' },
    });
    expect(r.status).toBe(400);
  });

  it('compra paga é creditada uma vez e o valor precisa conferir', async () => {
    const criado = await chamar(CRIAR_PACOTE, {
      usuario: admin,
      method: 'POST',
      body: { nome: 'Teste Lua', tokens: 50_000, precoCentavos: 1990 },
    });
    expect(criado.status).toBe(201);
    const pacote = (
      criado.json as { pacotes: Array<{ id: string; nome: string }> }
    ).pacotes.find((p) => p.nome === 'Teste Lua')!;

    const { compraId } = await criarPedidoDeCompra({
      userId: pessoa.id,
      pacoteId: pacote.id,
      ambiente: 'test',
    });
    const pago = {
      compraId,
      userId: pessoa.id,
      checkoutSessionId: `cs_test_${compraId}`,
      valorCentavos: 1990,
      moeda: 'brl',
      faturaExterna: `in_test_${compraId}`,
    };
    await expect(
      creditarCompra({ ...pago, valorCentavos: 100 })
    ).rejects.toThrow('não confere');
    await expect(creditarCompra(pago)).resolves.toEqual({
      creditada: true,
      duplicada: false,
    });
    // Webhook repetido: não credita de novo.
    await expect(creditarCompra(pago)).resolves.toEqual({
      creditada: false,
      duplicada: true,
    });
    const conta = await chamar(GET_DA_CONTA, { usuario: pessoa });
    expect(conta.status).toBe(200);
    expect(conta.json).toMatchObject({
      situacao: { saldoComprado: 50_700 },
    });

    const painel = await chamar(PAINEL, { usuario: admin });
    const compra = (
      painel.json as { compras: Array<Record<string, unknown>> }
    ).compras.find((c) => c.referencia === compraId);
    expect(compra).toMatchObject({
      origem: 'tokens',
      conta: pessoa.email,
      tokens: 50_000,
      valorCentavos: 1990,
    });

    const mes = new Date().toISOString().slice(0, 7);
    const kpis = await chamar(INDICADORES, {
      usuario: admin,
      path: `/api/admin/tokens/indicadores?mes=${mes}`,
    });
    expect(kpis.status).toBe(200);
    const k = kpis.json as {
      vendidos: number;
      comprasPagas: number;
      contasAcimaDoLimite: number;
    };
    expect(k.vendidos).toBeGreaterThanOrEqual(50_000);
    expect(k.comprasPagas).toBeGreaterThanOrEqual(1);
    expect(k.contasAcimaDoLimite).toBeGreaterThanOrEqual(1);

    // Editar e apagar o pacote não mexe na compra já feita.
    expect(
      (
        await chamar(EDITAR, {
          usuario: admin,
          method: 'PUT',
          params: { id: pacote.id },
          body: { nome: 'Teste Sol', tokens: 60_000, precoCentavos: 2990 },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await chamar(APAGAR, {
          usuario: admin,
          method: 'DELETE',
          params: { id: pacote.id },
        })
      ).status
    ).toBe(200);
    const [guardada] = await queryRows<{ pacote_nome: string; tokens: number }>(
      'SELECT pacote_nome, tokens FROM tokens_compras WHERE id = ?',
      [compraId]
    );
    expect(guardada).toEqual({ pacote_nome: 'Teste Lua', tokens: 50_000 });
  });

  it('limite por plano: o administrador define e pode tirar', async () => {
    const com = await chamar(LIMITE, {
      usuario: admin,
      method: 'PATCH',
      body: { planoId: PLANO, tokensMensais: 2000 },
    });
    expect(com.status).toBe(200);
    expect(
      (
        com.json as {
          planos: Array<{ id: string; tokensMensais: number | null }>;
        }
      ).planos.find((p) => p.id === PLANO)
    ).toMatchObject({ tokensMensais: 2000 });
    await chamar(LIMITE, {
      usuario: admin,
      method: 'PATCH',
      body: { planoId: PLANO, tokensMensais: null },
    });
    expect(await situacaoDosTokens(pessoa.id, 'patient')).toMatchObject({
      limiteDoPlano: null,
      disponivel: true,
    });
  });

  it('só administradores fazem a gestão; cada conta vê só os seus tokens', async () => {
    expect((await chamar(PAINEL, { usuario: null })).status).toBe(401);
    expect((await chamar(PAINEL, { usuario: pessoa })).status).toBe(403);
    expect(
      (
        await chamar(AJUSTAR, {
          usuario: pessoa,
          method: 'POST',
          body: { email: pessoa.email, tokens: 10, motivo: 'Tentativa' },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await chamar(CRIAR_PACOTE, {
          usuario: pessoa,
          method: 'POST',
          body: { nome: 'Teste X', tokens: 5000, precoCentavos: 500 },
        })
      ).status
    ).toBe(403);
    expect((await chamar(GET_DA_CONTA, { usuario: null })).status).toBe(401);
    const outra = await criarUsuario();
    expect((await chamar(GET_DA_CONTA, { usuario: outra })).json).toMatchObject(
      { situacao: { saldoComprado: 0 } }
    );
  });
});
