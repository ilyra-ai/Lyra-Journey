import { describe, expect, it } from 'vitest';

import { avisarPeriodosNovos, criarHistoria } from '@/lib/futuros/servico';
import type { PremissasDoTeatro } from '@/lib/futuros/teatro';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { queryRows } from '@/lib/mysql/pool';

import { criarUsuario } from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';

import { GET, POST } from './futuros/route';

const PREMISSAS: PremissasDoTeatro = {
  duvida: 'Mudar de cidade no próximo ano?',
  horizonte: '1a',
  caminhos: [
    { titulo: 'Mudar para o litoral', passo: 'Visitar três bairros' },
    { titulo: 'Ficar onde estou', passo: 'Reformar o apartamento' },
    { titulo: 'Testar por três meses', passo: 'Alugar por temporada' },
  ],
};

interface Estado {
  historias: {
    id: string;
    horizonte: string;
    periodo: string;
    premissas: { duvida: string };
    teatro: {
      aviso: string;
      fatos: { texto: string }[];
      ramos: { titulo: string }[];
    };
  }[];
  periodos: Record<string, { rotulo: string; historiaId: string | null }>;
  criada?: string;
}

describe('Meu Futuro: rota (tarefas 189 e 326)', () => {
  it('exige sessão; cria, guarda cifrado e devolve sem cache', async () => {
    expect((await chamar(GET, { usuario: null })).status).toBe(401);
    expect(
      (await chamar(POST, { usuario: null, method: 'POST', body: PREMISSAS }))
        .status
    ).toBe(401);
    const pessoa = await criarUsuario();
    const vazio = await chamar(GET, { usuario: pessoa });
    expect((vazio.json as Estado).historias).toEqual([]);
    const resposta = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PREMISSAS,
    });
    expect(resposta.status).toBe(201);
    expect(resposta.headers.get('cache-control')).toContain('no-store');
    const estado = resposta.json as Estado;
    const criada = estado.historias.find((h) => h.id === estado.criada)!;
    expect(criada.teatro.aviso).toBe('NÃO É PREVISÃO');
    expect(criada.teatro.ramos.map((r) => r.titulo)).toEqual([
      'Mudar para o litoral',
      'Ficar onde estou',
      'Testar por três meses',
    ]);
    // Conta de teste sem nascimento: o período não é inventado.
    expect(criada.teatro.fatos[0].texto).toMatch(/não é determinável/);
    expect(estado.periodos['1a'].historiaId).toBe(criada.id);
    expect(estado.periodos['1m'].historiaId).toBeNull();
    const [linha] = await queryRows<{ dados_cifrados: string }>(
      'SELECT dados_cifrados FROM historias_do_futuro WHERE id = ?',
      [criada.id]
    );
    expect(linha.dados_cifrados).toMatch(/^v1\./);
    expect(linha.dados_cifrados).not.toContain('litoral');
    const lido = (await chamar(GET, { usuario: pessoa })).json as Estado;
    expect(lido.historias.map((h) => h.id)).toEqual([criada.id]);
    const exportado = await exportarDadosDoTitular(pessoa.id);
    expect(
      (exportado.historias_do_futuro as Estado['historias']).map(
        (h) => h.premissas.duvida
      )
    ).toEqual([PREMISSAS.duvida]);
  });

  it('aceita uma história por horizonte em cada período do calendário', async () => {
    const pessoa = await criarUsuario();
    const dezembro = new Date('2026-12-21T13:00:00Z');
    const mensal = { ...PREMISSAS, horizonte: '1m' as const };
    await criarHistoria(pessoa.id, mensal, dezembro);
    await expect(
      criarHistoria(pessoa.id, mensal, new Date('2026-12-31T20:00:00Z'))
    ).rejects.toMatchObject({ statusCode: 409 });
    // Outro horizonte no mesmo mês continua livre.
    await criarHistoria(pessoa.id, { ...PREMISSAS, horizonte: '3m' }, dezembro);
    // Virou o mês em Brasília: a mensal libera de novo.
    const janeiro = new Date('2027-01-01T03:00:00Z');
    const estado = await criarHistoria(pessoa.id, mensal, janeiro);
    expect(
      estado.historias.map((h) => `${h.horizonte}:${h.periodo}`).sort()
    ).toEqual(['1m:2026-12', '1m:2027-01', '3m:2026-T4']);
    const repetida = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PREMISSAS,
    });
    expect(repetida.status).toBe(201);
    const outraVez = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PREMISSAS,
    });
    expect(outraVez.status).toBe(409);
    expect((outraVez.json as { error: string }).error).toContain(
      'já foi criada'
    );
  });

  it('avisa no sino uma vez quando o período vira, só nos horizontes usados', async () => {
    const pessoa = await criarUsuario();
    await criarHistoria(
      pessoa.id,
      { ...PREMISSAS, horizonte: '1m' },
      new Date('2026-12-21T13:00:00Z')
    );
    const avisos = () =>
      queryRows<{ title: string; dedupe_key: string; link: string }>(
        `SELECT title, dedupe_key, link FROM user_notifications
          WHERE user_id = ? AND kind = 'futuro_periodo'`,
        [pessoa.id]
      );
    await avisarPeriodosNovos(pessoa.id, new Date('2026-12-28T13:00:00Z'));
    expect(await avisos()).toEqual([]);
    const janeiro = new Date('2027-01-02T13:00:00Z');
    await avisarPeriodosNovos(pessoa.id, janeiro);
    await avisarPeriodosNovos(pessoa.id, janeiro);
    expect(await avisos()).toEqual([
      {
        title: 'Meu Futuro: começou janeiro de 2027',
        dedupe_key: 'futuro:1m:2027-01',
        link: '/futuros',
      },
    ]);
  });

  it('uma conta não vê as histórias de outra', async () => {
    const dona = await criarUsuario();
    const outra = await criarUsuario();
    await criarHistoria(dona.id, { ...PREMISSAS, horizonte: '6m' });
    const daOutra = (await chamar(GET, { usuario: outra })).json as Estado;
    expect(daOutra.historias).toEqual([]);
    expect(JSON.stringify(daOutra)).not.toContain('litoral');
  });

  it('recusa tema de risco e de saúde com orientação, e campos fora do esquema', async () => {
    const pessoa = await criarUsuario();
    const risco = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: { ...PREMISSAS, duvida: 'Não quero mais viver assim' },
    });
    expect(risco.status).toBe(422);
    expect((risco.json as { error: string }).error).toContain('188');
    const saude = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: { ...PREMISSAS, duvida: 'Parar de tomar o remédio?' },
    });
    expect(saude.status).toBe(422);
    for (const body of [
      { ...PREMISSAS, dataDeNascimento: '1990-01-01' },
      { ...PREMISSAS, horizonte: '2a' },
    ])
      expect(
        (await chamar(POST, { usuario: pessoa, method: 'POST', body })).status
      ).toBe(400);
    const [{ total }] = await queryRows<{ total: number }>(
      'SELECT COUNT(*) AS total FROM historias_do_futuro WHERE user_id = ?',
      [pessoa.id]
    );
    expect(Number(total)).toBe(0);
  });
});
