import { describe, expect, it } from 'vitest';

import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import {
  lerPerguntaDaNoite,
  responderPergunta,
  type EstadoDaPergunta,
} from '@/lib/pergunta-da-noite/servico';

import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import * as rota from './pergunta-da-noite/route';

const NOITE = new Date('2026-12-16T23:30:00Z');
const MANHA = new Date('2026-12-17T11:00:00Z');
const RELATO = 'A conversa com a chefe no trabalho ficou na cabeça.';

async function comMapa(nome: string) {
  const pessoa = await criarUsuario('patient', nome);
  await executeStatement(
    `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
     birth_location='São Paulo', birth_latitude=-23.5505,
     birth_longitude=-46.6333, birth_timezone='America/Sao_Paulo' WHERE id=?`,
    [pessoa.id]
  );
  return pessoa;
}
const apagar = (usuario: UsuarioDeTeste | null, noite: string) =>
  chamar(rota.DELETE, {
    method: 'DELETE',
    usuario,
    path: `/api/pergunta-da-noite?noite=${noite}`,
  });

describe('pergunta da noite e leitura da manhã (tarefa 262)', () => {
  it('exige sessão e cidade, e recusa resposta inválida', async () => {
    expect((await chamar(rota.GET, { usuario: null })).status).toBe(401);
    expect((await apagar(null, '2026-12-16')).status).toBe(401);
    const semCidade = await criarUsuario('patient', 'PerguntaSemCidade');
    expect((await chamar(rota.GET, { usuario: semCidade })).json).toEqual({
      estado: null,
    });
    const pessoa = await comMapa('PerguntaInvalida');
    for (const body of [
      {},
      { noite: '2026-12-16', resposta: '  ' },
      { noite: '2026-12-16', resposta: 'a'.repeat(501) },
      { noite: 'ontem', resposta: 'Oi' },
      { noite: '2026-12-16', resposta: 'Oi', userId: 'outro' },
    ])
      expect(
        (await chamar(rota.PUT, { method: 'PUT', usuario: pessoa, body }))
          .status
      ).toBe(400);
  });

  it('guarda cifrado à noite, lê de manhã e exporta', async () => {
    const pessoa = await comMapa('PerguntaGuarda');
    const aberta = (await lerPerguntaDaNoite(pessoa.id, NOITE))!;
    expect(aberta).toMatchObject({
      periodo: 'noite',
      noite: '2026-12-16',
      resposta: null,
      leitura: null,
    });
    const entrada = { noite: aberta.noite, resposta: 'Primeira versão' };
    await responderPergunta(pessoa.id, entrada, NOITE);
    await responderPergunta(pessoa.id, { ...entrada, resposta: RELATO }, NOITE);
    const linhas = await queryRows<{ dados_cifrados: string }>(
      'SELECT dados_cifrados FROM perguntas_da_noite WHERE user_id=?',
      [pessoa.id]
    );
    expect(linhas).toHaveLength(1);
    expect(linhas[0].dados_cifrados).toMatch(/^v1\./);
    expect(linhas[0].dados_cifrados).not.toContain('conversa');
    const manha = (await lerPerguntaDaNoite(pessoa.id, MANHA))!;
    expect(manha).toMatchObject({ periodo: 'dia', resposta: RELATO });
    expect(manha.leitura!.textos[0]).toContain('trabalho');
    expect(manha.leitura!.textos).toHaveLength(2);
    await expect(
      responderPergunta(pessoa.id, entrada, MANHA)
    ).rejects.toMatchObject({ statusCode: 409 });
    const exportado = await exportarDadosDoTitular(pessoa.id);
    expect(exportado.perguntas_da_noite).toEqual([
      { noite: '2026-12-16', pergunta: aberta.pergunta, resposta: RELATO },
    ]);
  });

  it('mostra o apoio na hora quando há risco à vida', async () => {
    const pessoa = await comMapa('PerguntaApoio');
    const estado = await responderPergunta(
      pessoa.id,
      { noite: '2026-12-16', resposta: 'Não quero mais viver' },
      NOITE
    );
    expect(estado.apoio).toContain('188');
  });

  it('uma conta não lê nem apaga a resposta de outra', async () => {
    const dona = await comMapa('PerguntaDona');
    const outra = await comMapa('PerguntaOutra');
    const entrada = { noite: '2026-12-16', resposta: RELATO };
    await responderPergunta(dona.id, entrada, NOITE);
    const daOutra = (await chamar(rota.GET, { usuario: outra })).json as {
      estado: EstadoDaPergunta;
    };
    expect(JSON.stringify(daOutra)).not.toContain('chefe');
    expect((await apagar(outra, '2026-12-16')).status).toBe(404);
    expect((await apagar(dona, 'x')).status).toBe(400);
    expect((await apagar(dona, '2026-12-16')).status).toBe(200);
    expect((await apagar(dona, '2026-12-16')).status).toBe(404);
  });
});
