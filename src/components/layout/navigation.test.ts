import { describe, expect, it } from 'vitest';

import type { AppPageConfig } from '@/lib/site-page-config/schema';
import { getDefaultPageConfig } from '@/lib/site-page-config/defaults';

import {
  getPageMeta,
  getVisibleNavigation,
  navegacaoDoConvidado,
  ROTAS_DO_MENU_SUPERIOR,
  rotuloDaLyra,
  rotuloDoInicio,
} from './navigation';
import { rotaLiberadaNoPlano } from '@/lib/plans/rotas';

const INICIO_DA_NAVEGACAO = [
  '/chat',
  '/',
  '/dia',
  '/semana',
  '/respiracao',
  '/plan',
];

// Com uma configuração salva, "Meu céu avançado" e o "Meu Futuro"
// (rotas posteriores ao registro) entram logo depois das antecessoras. As
// "Conexões da Alma" são só do administrador (tarefa 268).
const INICIO_COM_CEU_AVANCADO = [
  '/chat',
  '/',
  '/inovacoes',
  '/futuros',
  // A Alma Gêmea é de todos os planos desde a tarefa 375.
  '/conexoes',
  '/dia',
  '/semana',
];

function semAsPaginas(hrefs: string[]): AppPageConfig {
  const config: AppPageConfig = getDefaultPageConfig('app');
  return {
    ...config,
    sidebar: {
      ...config.sidebar,
      items: config.sidebar.items.filter((item) => !hrefs.includes(item.href)),
    },
  };
}

describe('navegação com configuração salva', () => {
  it('oferece Planos aos usuários comuns e preserva somente a gestão para administradores', () => {
    const config = semAsPaginas(['/planos']);
    expect(
      getVisibleNavigation(false, config).some(
        (item) => item.href === '/planos'
      )
    ).toBe(true);
    expect(
      getVisibleNavigation(true, config).some((item) => item.href === '/planos')
    ).toBe(false);
    expect(
      getVisibleNavigation(true, config).some(
        (item) => item.href === '/admin/plans'
      )
    ).toBe(true);
    config.sidebar.items.push({
      href: '/planos',
      label: 'Minha assinatura',
      description: 'Meus planos',
      visible: true,
    });
    expect(
      getVisibleNavigation(false, config).find(
        (item) => item.href === '/planos'
      )?.label
    ).toBe('Minha assinatura');
    expect(getPageMeta('/planos', config).title).toBe('Minha assinatura');
    expect(
      getVisibleNavigation(true, config).some((item) => item.href === '/planos')
    ).toBe(false);
  });
  it('"Alma Gêmea" fica no menu superior, só para o administrador (tarefa 284)', () => {
    const config = getDefaultPageConfig('app');
    const noMenu = (admin: boolean) => {
      const itens = getVisibleNavigation(admin, config, (href) =>
        rotaLiberadaNoPlano(href, null, admin)
      );
      return ROTAS_DO_MENU_SUPERIOR.flatMap(
        (href) => itens.find((item) => item.href === href)?.label ?? []
      );
    };
    expect(noMenu(true)).toEqual(
      expect.arrayContaining(['Meu Futuro', 'Alma Gêmea'])
    );
    // Sem o plano carregado nada que dependa dele aparece (tarefa 375).
    expect(noMenu(false)).not.toContain('Alma Gêmea');
  });

  it('"Alma Gêmea" vem antes da Lyra no menu superior (tarefa 335)', () => {
    expect(ROTAS_DO_MENU_SUPERIOR.slice(0, 3)).toEqual([
      '/',
      '/conexoes',
      '/chat',
    ]);
  });

  it('convidado vê as páginas da pessoa, sem administração nem perfil (tarefa 269)', () => {
    const itens = navegacaoDoConvidado(getDefaultPageConfig('app'));
    const hrefs = itens.map((item) => item.href);
    expect(hrefs).toEqual(
      expect.arrayContaining([
        '/',
        '/chat',
        '/futuros',
        '/conexoes',
        '/semana',
        '/planos',
      ])
    );
    expect(itens.some((item) => item.adminOnly)).toBe(false);
    for (const href of ['/profile', '/linha-do-tempo', '/goals'])
      expect(hrefs).not.toContain(href);
  });

  it('atualiza nomes antigos da Lyra sem alterar destino, atalho ou permissões', () => {
    const config = getDefaultPageConfig('app');
    const chat = config.sidebar.items.find((item) => item.href === '/chat')!;
    chat.label = 'Chat IA';
    const item = getVisibleNavigation(false, config).find(
      (destino) => destino.href === '/chat'
    );
    expect(item).toMatchObject({
      label: 'Lyra',
      href: '/chat',
      shortcut: 'G C',
    });
    expect(getPageMeta('/chat', config).title).toBe('Lyra');
    expect(rotuloDaLyra(' Chat AI ')).toBe('Lyra');
    expect(rotuloDaLyra('Lyra AI')).toBe('Lyra');
    expect(
      getVisibleNavigation(false, config, (href) => href !== '/chat')
    ).not.toContainEqual(item);
    chat.visible = false;
    expect(
      getVisibleNavigation(true, config).some(
        (destino) => destino.href === '/chat'
      )
    ).toBe(false);
  });

  it('chama a página inicial de Início, também em configurações antigas (tarefa 342)', () => {
    const config = getDefaultPageConfig('app');
    const inicio = config.sidebar.items.find((item) => item.href === '/')!;
    expect(
      getVisibleNavigation(false, config).find((i) => i.href === '/')?.label
    ).toBe('Início');
    inicio.label = 'Painel';
    expect(
      getVisibleNavigation(false, config).find((i) => i.href === '/')?.label
    ).toBe('Início');
    expect(getPageMeta('/', config).title).toBe('Início');
    expect(rotuloDoInicio(' Dashboard ')).toBe('Início');
    inicio.label = 'Minha casa';
    expect(getPageMeta('/', config).title).toBe('Minha casa');
  });

  it('mantém o nome personalizado do construtor e o padrão novo', () => {
    const config = getDefaultPageConfig('app');
    const chat = config.sidebar.items.find((item) => item.href === '/chat')!;
    expect(chat.label).toBe('Lyra');
    expect(config.header.assistantLabel).toBe('Lyra');
    chat.label = 'Minha companhia';
    expect(getPageMeta('/chat', config).title).toBe('Minha companhia');
    expect(rotuloDaLyra('Minha companhia')).toBe('Minha companhia');
  });

  it('a configuração padrão começa por Lyra, Início, Meu dia e Semanal', () => {
    const config: AppPageConfig = getDefaultPageConfig('app');
    expect(config.sidebar.items.map((i) => i.href).slice(0, 6)).toEqual(
      INICIO_DA_NAVEGACAO
    );
  });

  it('página nova fora da configuração entra depois da sua antecessora', () => {
    const hrefs = getVisibleNavigation(false, semAsPaginas(['/dia'])).map(
      (i) => i.href
    );
    expect(hrefs.slice(0, INICIO_COM_CEU_AVANCADO.length)).toEqual(
      INICIO_COM_CEU_AVANCADO
    );
    expect(hrefs.filter((h) => h === '/dia')).toHaveLength(1);
    expect(hrefs.some((h) => h.startsWith('/admin'))).toBe(false);
  });

  it('configuração salva antes da tarefa 44 ganha Semanal e Respiração depois do Meu dia', () => {
    const itens = getVisibleNavigation(
      false,
      semAsPaginas(['/semana', '/respiracao'])
    );
    expect(
      itens.map((i) => i.href).slice(0, INICIO_COM_CEU_AVANCADO.length)
    ).toEqual(INICIO_COM_CEU_AVANCADO);
    expect(itens.find((i) => i.href === '/semana')?.label).toBe('Semanal');
    expect(itens.find((i) => i.href === '/respiracao')?.label).toBe(
      'Respiração'
    );
  });
  it('fixa Lyra antes do Painel em configurações antigas sem reordenar os demais', () => {
    const config = getDefaultPageConfig('app');
    const chat = config.sidebar.items.find((item) => item.href === '/chat')!;
    config.sidebar.items = [
      ...config.sidebar.items.filter((item) => item.href !== '/chat').reverse(),
      chat,
    ];
    const outros = config.sidebar.items
      .filter((item) => !['/chat', '/admin/content'].includes(item.href))
      .map((item) => item.href);
    const itens = getVisibleNavigation(true, config);
    expect(itens[0]).toMatchObject({ href: '/chat', section: 'Principal' });
    // Rotas novas ausentes do registro antigo continuam sendo inseridas.
    expect(
      itens
        .slice(1)
        .map((item) => item.href)
        .filter((href) => outros.includes(href))
    ).toEqual(outros);
    expect(getVisibleNavigation(false)[0].href).toBe('/chat');
  });
});

it.each([
  '/admin/payments',
  '/admin/payments/',
  '/admin/fiscal',
  '/admin/fiscal?origem=antiga',
  '/admin/puck',
  '/admin/page-builder',
  '/admin/page-builder/',
  '/admin/page-builder/antigo',
  '/admin/page-builder?origem=antiga',
  '/admin/page-builder#editor',
])('configuração antiga não reintroduz %s no menu ou na busca', (href) => {
  const config = getDefaultPageConfig('app');
  config.sidebar.items.push({
    href,
    label: 'Editor antigo',
    description: 'Configuração histórica',
    visible: true,
  });
  const itens = getVisibleNavigation(true, config);
  expect(itens.some((item) => item.href === href)).toBe(false);
  expect(itens.some((item) => item.href === '/admin/content')).toBe(false);
  expect(itens.some((item) => item.href === '/admin/page-builder')).toBe(false);
});
