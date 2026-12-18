import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { painelDoChatSchema } from '@/lib/chat/partes';
import {
  MensagemDaConversa,
  type DensidadeDaConversa,
  type MensagemDaConversaProps,
} from './MensagemDaConversa';

const nada = () => undefined;

const apresentar = (
  densidade: DensidadeDaConversa,
  props: Partial<MensagemDaConversaProps> = {}
) =>
  renderToStaticMarkup(
    createElement(MensagemDaConversa, {
      texto: '',
      daPessoa: false,
      aoPerguntar: nada,
      ocupada: false,
      ...props,
      densidade,
    })
  );

/** O texto que a pessoa lê, sem a marcação. */
const textoVisivel = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const RESPOSTA = [
  '**Lua em Leão** pede *calor* e presença.',
  '',
  '| Dia | Leitura |',
  '| --- | --- |',
  '| Hoje | Expressão |',
  '',
  '- Escreva uma intenção',
  '- [Saiba mais](https://lyra.example/lua)',
  '',
  '[clique](javascript:alert%281%29) <img src=x onerror=alert(1)>',
].join('\n');

describe('núcleo das mensagens do chat (tarefa 147.CHAT.01)', () => {
  it('mostra a mesma resposta nos chats compacto e completo', () => {
    const compacto = apresentar('compacto', { texto: RESPOSTA });
    const completo = apresentar('completo', { texto: RESPOSTA });
    expect(textoVisivel(compacto)).toBe(textoVisivel(completo));
    for (const html of [compacto, completo]) {
      expect(html).toContain('<strong>Lua em Leão</strong>');
      expect(html).toContain('<table');
      expect(html).toContain('<li>Escreva uma intenção</li>');
      expect(html).not.toContain('href="javascript:');
      expect(html).not.toContain('onerror=');
    }
  });

  it('oferece as mesmas ações nas duas superfícies quando liberadas', () => {
    const acoes = {
      texto: 'Resposta pronta.',
      aoRefazer: nada,
      aoFavoritar: async () => undefined,
    };
    for (const densidade of ['compacto', 'completo'] as const) {
      const html = apresentar(densidade, acoes);
      expect(html).toContain('Copiar');
      expect(html).toContain('Refazer');
      expect(html).toContain('Favoritar resposta da Lyra');
    }
  });

  it('não oferece ações durante o fluxo nem refazer na pergunta', () => {
    expect(
      apresentar('compacto', { texto: 'Escreven', emFluxo: true })
    ).not.toContain('Copiar');
    const pergunta = apresentar('compacto', {
      texto: 'Como está minha Lua?',
      daPessoa: true,
    });
    expect(pergunta).toContain('Você disse:');
    expect(pergunta).not.toContain('Refazer');
  });

  it('avisa a resposta incompleta e mantém os painéis nas duas superfícies', () => {
    const painel = painelDoChatSchema.parse({
      tipo: 'painel',
      versao: 1,
      titulo: 'Seus registros',
      geradoEm: '2026-12-18T12:00:00.000Z',
      indisponivel: 'sem-dados',
      dias: [],
    });
    for (const densidade of ['compacto', 'completo'] as const) {
      const html = apresentar(densidade, {
        texto: 'Parte da resposta',
        incompleta: true,
        partes: [painel],
      });
      expect(html).toContain('Resposta incompleta');
      // O painel é carregado sob demanda; no servidor aparece o aviso.
      expect(html).toContain('Abrindo seus registros');
    }
  });
});
