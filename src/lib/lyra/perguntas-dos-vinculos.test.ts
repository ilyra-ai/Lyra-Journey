import { describe, expect, it } from 'vitest';

import { generateLocalAssistantReply } from '@/lib/ai/chat-engine';
import { getAstrologicalContext } from '@/lib/astrology/engine';
import { calcularMapaNatal } from '@/lib/astrology/mapa-natal';
import { PERGUNTAS_DE_PARENTESCO } from '@/lib/site-page-config/perguntas-de-parentesco';

import { alvoDaPergunta } from './perguntas-dos-vinculos';
import { responderComoLyra } from './responder';
import { lerVinculosFamiliares, ponderarVinculos } from './vinculos-familiares';

// Pessoa fictícia.
const mapa = calcularMapaNatal(
  {
    data: '1990-12-01',
    hora: '10:30',
    latitude: -23.5475,
    longitude: -46.6361,
    fuso: 'America/Sao_Paulo',
  },
  new Date('2026-12-19T12:00:00Z')
);

describe('Perguntas sobre parentes no chat', () => {
  it.each(PERGUNTAS_DE_PARENTESCO)(
    'responde "%s" com a leitura dos vínculos',
    (pergunta) => {
      const resposta = responderComoLyra(pergunta, { nome: 'Ana', mapa });
      expect(resposta?.assunto).toMatch(/^vinculo-(?!sem|indisponivel)/);
      expect(resposta?.texto).toContain('Para olhar com calma');
      expect(resposta?.texto).toContain('Leitura simbólica do mapa');
    }
  );

  it('são curtas, sem repetição e sem tom de medo ou promessa', () => {
    expect(new Set(PERGUNTAS_DE_PARENTESCO).size).toBe(
      PERGUNTAS_DE_PARENTESCO.length
    );
    for (const pergunta of PERGUNTAS_DE_PARENTESCO) {
      expect(pergunta.length).toBeLessThanOrEqual(56);
      expect(pergunta).toMatch(/\?$/);
      expect(pergunta).not.toMatch(/morte|doen|trai|vai acontecer|maldi/i);
    }
  });

  it.each([
    ['O que o meu mapa diz sobre a minha mãe?', ['mae']],
    ['Meu vínculo com minha avó', ['avos-maternos', 'avos-paternos']],
    ['O que puxei da minha avó paterna?', ['avos-paternos']],
    ['Leia o meu laço com meus pais', ['mae', 'pai']],
    ['Como é o vínculo com minha irmã caçula?', ['irmaos-mais-novos']],
    ['O que o mapa diz de mim e meu marido?', ['conjuge']],
  ])('reconhece o parente em "%s"', (pergunta, ids) => {
    expect(alvoDaPergunta(pergunta)).toEqual({ tipo: 'vinculos', ids });
  });

  it('não põe leitura simbólica no lugar de um assunto sério ou do dia a dia', () => {
    for (const pergunta of [
      'Minha mãe está doente, o que o mapa diz?',
      'Meu pai faleceu e sinto falta do nosso vínculo',
      'Meu marido me ameaçou, e o nosso laço?',
      'Que presente compro para minha mãe?',
      'Qual é a minha casa 4 no mapa?',
    ])
      expect(alvoDaPergunta(pergunta)).toBeNull();
  });

  it('a pergunta sobre a família mostra o laço de mais apoio e o de mais atenção', () => {
    const { vinculos } = lerVinculosFamiliares(mapa)!;
    const texto = responderComoLyra(PERGUNTAS_DE_PARENTESCO[0], {
      mapa,
    })!.texto;
    const saldos = vinculos.map((v) => v.apoios.length - v.atritos.length);
    const maior = vinculos[saldos.indexOf(Math.max(...saldos))];
    expect(texto).toContain(`Onde aparece mais apoio: ${maior.nome}`);
    expect(texto).toMatch(/Onde o mapa pede mais atenção: .+/);
  });

  it('diz o que falta quando não há mapa, regra ou plano', () => {
    const pergunta = 'O que eu carrego da minha mãe sem perceber?';
    expect(
      responderComoLyra(pergunta, { mapa: null, faltando: ['data'] })?.assunto
    ).toBe('mapa-indisponivel');
    expect(
      responderComoLyra('O que o mapa diz do meu primo?', { mapa })?.assunto
    ).toBe('vinculo-sem-regra');
    const contexto = {
      profile: null,
      latestMetric: null,
      lyra: { mapa: null },
    };
    expect(
      generateLocalAssistantReply(pergunta, { ...contexto, astrology: null })
    ).toContain('não está incluída no seu plano');
    expect(
      generateLocalAssistantReply(pergunta, {
        ...contexto,
        astrology: getAstrologicalContext(new Date('2026-12-19T12:00:00Z')),
        lyra: { mapa },
      })
    ).toContain('o que o seu mapa mostra');
  });
});

describe('"Pesa para você hoje?" muda a leitura (tarefa 277)', () => {
  const leitura = lerVinculosFamiliares(mapa)!;
  const pai = leitura.vinculos.find((v) => v.id === 'pai')!;
  const mae = leitura.vinculos.find((v) => v.id === 'mae')!;

  it('sem resposta, nada muda', () => {
    expect(ponderarVinculos(leitura, {})).toEqual(leitura);
    expect([pai.tom, mae.tom]).toEqual(['atrito', 'apoio']);
  });

  it('o que não pesa deixa de pedir atenção; o que pesa vem primeiro', () => {
    const nova = ponderarVinculos(leitura, { pai: 'nao', mae: 'sim' });
    expect(nova.vinculos[0]).toMatchObject({ id: 'mae', tom: 'atrito' });
    expect(nova.vinculos.at(-1)).toMatchObject({ id: 'pai', atritos: [] });
    expect(nova.vinculos.at(-1)!.tom).not.toBe('atrito');
    // O mapa em si não é alterado: mudar de ideia traz a leitura de volta.
    expect(pai.atritos.length).toBeGreaterThan(0);
    expect(
      ponderarVinculos(leitura, { pai: 'as-vezes' }).vinculos.find(
        (v) => v.id === 'pai'
      )!.atritos
    ).toEqual(pai.atritos);
  });

  it('a conversa segue a resposta e não insiste no que foi resolvido', () => {
    const responder = (
      pergunta: string,
      pesosDosVinculos: Parameters<typeof ponderarVinculos>[1]
    ) => responderComoLyra(pergunta, { nome: 'Ana', mapa, pesosDosVinculos })!;
    const sobreOPai = responder('O que o mapa diz sobre o meu pai?', {
      pai: 'nao',
    }).texto;
    expect(sobreOPai).toContain('não pesa hoje');
    expect(sobreOPai).not.toContain('O que pede atenção');

    const familia = 'O que o meu mapa diz da minha família?';
    expect(responder(familia, { mae: 'sim' }).texto).toContain(
      'Onde vale mais atenção: Mãe'
    );
    const tudoBem = Object.fromEntries(
      leitura.vinculos.map((v) => [v.id, 'nao' as const])
    );
    expect(responder(familia, tudoBem).texto).toContain(
      'nenhum vínculo pede atenção agora'
    );
  });
});
