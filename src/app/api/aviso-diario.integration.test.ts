import { decodeProtectedHeader, importJWK, jwtVerify } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { enviarAvisosDoDia } from '@/lib/aviso-diario/servico';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { executeStatement, queryRows } from '@/lib/mysql/pool';

import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import * as rota from './aviso-diario/route';
import * as mensagem from './aviso-diario/mensagem/route';

const endereco = (nome: string) =>
  `https://fcm.googleapis.com/fcm/send/${nome}-${crypto.randomUUID()}`;

async function comCidade(nome: string) {
  const pessoa = await criarUsuario('patient', nome);
  await executeStatement(
    `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
     birth_location='São Paulo', birth_latitude=-23.5505,
     birth_longitude=-46.6333, birth_timezone='America/Sao_Paulo' WHERE id=?`,
    [pessoa.id]
  );
  return pessoa;
}
const salvar = (usuario: UsuarioDeTeste | null, body: unknown) =>
  chamar(rota.PUT, { method: 'PUT', usuario, body });

/** Liga o aviso das 8h e volta o relógio da escolha para ontem. */
async function ligado(nome: string, destino = endereco(nome)) {
  const pessoa = await comCidade(nome);
  const r = await salvar(pessoa, {
    ativo: true,
    hora: '08:00',
    endereco: destino,
  });
  expect(r.status).toBe(200);
  await executeStatement(
    "UPDATE avisos_diarios SET definida_em='2030-01-01' WHERE user_id=?",
    [pessoa.id]
  );
  return { pessoa, destino };
}
/** Serviço de push de teste: só este endereço é da nossa conta. */
function servico(status: number) {
  const espia = vi.fn<typeof fetch>(async () => new Response(null, { status }));
  vi.stubGlobal('fetch', espia);
  return (destino: string) =>
    espia.mock.calls.filter(([url]) => url === destino);
}
const AS_8 = new Date('2030-01-10T11:00:30Z');
const AMANHA = new Date('2030-01-11T11:00:30Z');

describe('aviso diário opcional (tarefa 263)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('começa desligado, exige sessão e recusa dados inválidos', async () => {
    expect((await chamar(rota.GET, { usuario: null })).status).toBe(401);
    expect((await chamar(mensagem.GET, { usuario: null })).status).toBe(401);
    expect((await salvar(null, {})).status).toBe(401);
    const pessoa = await comCidade('AvisoPadrao');
    const { json } = await chamar(rota.GET, { usuario: pessoa });
    expect(json).toMatchObject({
      estado: { ativo: false, proximo: null, aparelhos: 0 },
    });
    for (const body of [
      { ativo: true, hora: '8h' },
      { ativo: true, hora: '25:00' },
      // Ligar exige um aparelho.
      { ativo: true, hora: '08:00' },
      { ativo: true, hora: '08:00', endereco: 'https://127.0.0.1/x' },
      { ativo: true, hora: '08:00', userId: 'outro' },
    ])
      expect((await salvar(pessoa, body)).status).toBe(400);
    expect(
      await queryRows('SELECT ativo FROM avisos_diarios WHERE user_id=?', [
        pessoa.id,
      ])
    ).toEqual([]);
    const semCidade = await criarUsuario('patient', 'AvisoSemCidade');
    expect((await chamar(rota.GET, { usuario: semCidade })).json).toEqual({
      estado: null,
    });
    expect(
      (
        await salvar(semCidade, {
          ativo: true,
          hora: '08:00',
          endereco: endereco('sem-cidade'),
        })
      ).status
    ).toBe(409);
  });

  it('envia um por dia, assinado e sem conteúdo', async () => {
    const { pessoa, destino } = await ligado('AvisoEnvia');
    const [guardado] = await queryRows<{ endereco_cifrado: string }>(
      'SELECT endereco_cifrado FROM avisos_aparelhos WHERE user_id=?',
      [pessoa.id]
    );
    expect(guardado.endereco_cifrado).toMatch(/^v1\./);
    const chamadas = servico(201);
    // Duas instâncias ao mesmo tempo e uma nova passada no mesmo dia.
    await Promise.all([enviarAvisosDoDia(AS_8), enviarAvisosDoDia(AS_8)]);
    await enviarAvisosDoDia(new Date(AS_8.getTime() + 60_000));
    expect(chamadas(destino)).toHaveLength(1);
    const opcoes = chamadas(destino)[0][1]!;
    expect(opcoes.body).toBeUndefined();
    const cabecalhos = opcoes.headers as Record<string, string>;
    const [, jwt, k] = /^vapid t=(.+), k=(.+)$/.exec(cabecalhos.Authorization)!;
    expect(decodeProtectedHeader(jwt)).toEqual({ alg: 'ES256', typ: 'JWT' });
    const ponto = Buffer.from(k, 'base64url');
    expect(ponto).toHaveLength(65);
    const { payload } = await jwtVerify(
      jwt,
      await importJWK(
        {
          kty: 'EC',
          crv: 'P-256',
          x: ponto.subarray(1, 33).toString('base64url'),
          y: ponto.subarray(33).toString('base64url'),
        },
        'ES256'
      ),
      { currentDate: AS_8 }
    );
    expect(payload.aud).toBe('https://fcm.googleapis.com');
    await enviarAvisosDoDia(AMANHA);
    expect(chamadas(destino)).toHaveLength(2);
  });

  it('desligar apaga os aparelhos e cala o aviso', async () => {
    const { pessoa, destino } = await ligado('AvisoDesliga');
    const r = await salvar(pessoa, { ativo: false, hora: '08:00' });
    expect(r.json).toMatchObject({ estado: { ativo: false, aparelhos: 0 } });
    const chamadas = servico(201);
    await enviarAvisosDoDia(AS_8);
    expect(chamadas(destino)).toHaveLength(0);
  });

  it('esquece o aparelho encerrado e não insiste depois de falhar', async () => {
    const encerrado = await ligado('AvisoEncerrado');
    servico(410);
    await enviarAvisosDoDia(AS_8);
    expect(
      (await chamar(rota.GET, { usuario: encerrado.pessoa })).json
    ).toMatchObject({ estado: { ativo: true, aparelhos: 0 } });
    const falho = await ligado('AvisoFalho');
    const chamadas = servico(503);
    await enviarAvisosDoDia(AS_8);
    await enviarAvisosDoDia(new Date(AS_8.getTime() + 60_000));
    expect(chamadas(falho.destino)).toHaveLength(1);
  });

  it('o mesmo navegador passa a ser só da última conta', async () => {
    const primeira = await ligado('AvisoPrimeira');
    const segunda = await ligado('AvisoSegunda', primeira.destino);
    const donos = await queryRows<{ user_id: string }>(
      'SELECT user_id FROM avisos_aparelhos WHERE user_id IN (?, ?)',
      [primeira.pessoa.id, segunda.pessoa.id]
    );
    expect(donos).toEqual([{ user_id: segunda.pessoa.id }]);
  });

  it('a mensagem fala só do céu e a preferência entra na exportação', async () => {
    const { pessoa } = await ligado('AvisoMensagem');
    const { status, json } = await chamar(mensagem.GET, { usuario: pessoa });
    expect(status).toBe(200);
    expect(json).toEqual({
      titulo: expect.stringMatching(/^A Lua (entrou|segue) em /),
      corpo: expect.stringContaining('Seu dia já está pronto.'),
    });
    const exportado = await exportarDadosDoTitular(pessoa.id);
    expect(exportado.avisos_diarios).toEqual([
      expect.objectContaining({ hora: '08:00' }),
    ]);
    expect(JSON.stringify(exportado)).not.toContain('endereco_cifrado');
  });
});
