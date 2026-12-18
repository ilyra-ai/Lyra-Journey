import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET } from './route';
import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../../../tests/integration/fixtures';
import { chamar } from '../../../../../tests/integration/http';
import { executeStatement } from '@/lib/mysql/pool';
import type { PendenciasDoAdmin } from '@/lib/admin/pendencias';

let admin: UsuarioDeTeste, pessoa: UsuarioDeTeste;
const evento = randomUUID();
const ler = async () =>
  (await chamar(GET, { usuario: admin })).json as PendenciasDoAdmin;
const webhooks = (dados: PendenciasDoAdmin) =>
  dados.pendencias.find((p) => p.chave === 'webhooks-com-erro')?.quantidade ??
  0;

beforeAll(async () => {
  admin = await criarUsuario('admin');
  pessoa = await criarUsuario();
});
afterAll(async () => {
  await executeStatement('DELETE FROM billing_webhook_events WHERE id = ?', [
    evento,
  ]);
});

describe('GET /api/admin/pendencias', () => {
  it('só responde ao administrador', async () => {
    expect((await chamar(GET, { usuario: null })).status).toBe(401);
    expect((await chamar(GET, { usuario: pessoa })).status).toBe(403);
  });

  it('conta um aviso da Stripe com erro na área Financeiro', async () => {
    const antes = await ler();
    await executeStatement(
      "INSERT INTO billing_webhook_events(id,provider,external_event_id,event_type,status,error_message) VALUES(?,'stripe',?,'invoice.paid','error','falha de teste')",
      [evento, `evt_teste_${evento}`]
    );
    const depois = await ler();
    expect(webhooks(depois)).toBe(webhooks(antes) + 1);
    expect(depois.porArea.financeiro).toBe((antes.porArea.financeiro ?? 0) + 1);
    const item = depois.pendencias.find((p) => p.chave === 'webhooks-com-erro');
    expect(item?.href).toBe('/admin/dashboard?aba=pagamentos');
    // Só números e rótulos: nada do conteúdo do evento sai na resposta.
    expect(JSON.stringify(depois)).not.toContain('falha de teste');
  });
});
