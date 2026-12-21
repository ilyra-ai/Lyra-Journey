import {
  Coins,
  CalendarRange,
  CreditCard,
  Database,
  History,
  Landmark,
  PenLine,
  Receipt,
  Sparkles,
  UsersRound,
  Wallet,
  Wind,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppPageConfig } from '@/lib/site-page-config/schema';
import type { NavigationItem } from './navigation';

type DefinicaoDeSubmenu = {
  id: string;
  titulo: string;
  icone: LucideIcon;
  destinos: string[];
};

export type SubmenuLateral = Omit<DefinicaoDeSubmenu, 'destinos'> & {
  itens: NavigationItem[];
};

export type SecaoLateral = {
  id: string;
  titulo: string;
  itens: NavigationItem[];
  submenus: SubmenuLateral[];
};

type DefinicaoDeSecao = {
  id: string;
  titulo: string;
  chave?: keyof AppPageConfig['sidebar']['sectionLabels'];
  rotuloAnterior?: string;
  destinos: string[];
  submenus: DefinicaoDeSubmenu[];
};

// Taxonomia de navegação: os dados e as permissões continuam vindo do catálogo
// e do plano. Esta estrutura só organiza os destinos já filtrados.
const SECOES: DefinicaoDeSecao[] = [
  {
    id: 'dia-a-dia',
    titulo: 'Dia a dia',
    chave: 'principal',
    rotuloAnterior: 'Principal',
    destinos: [
      '/chat',
      '/',
      '/semana',
      '/inovacoes',
      '/futuros',
      '/conexoes',
      '/dia',
    ],
    submenus: [],
  },
  {
    id: 'jornada',
    titulo: 'Minha jornada',
    chave: 'personal',
    rotuloAnterior: 'Pessoal',
    destinos: [],
    submenus: [
      {
        id: 'planejamento',
        titulo: 'Planejamento e hábitos',
        icone: CalendarRange,
        destinos: ['/plan', '/goals', '/rotinas', '/lembretes'],
      },
      {
        id: 'bem-estar',
        titulo: 'Práticas de bem-estar',
        icone: Wind,
        destinos: ['/respiracao', '/meditacoes', '/foco', '/descanso'],
      },
      {
        id: 'evolucao',
        titulo: 'Registros e evolução',
        icone: History,
        destinos: [
          '/alimentacao',
          '/acompanhamentos',
          '/acontecimentos',
          '/experiencias',
          '/linha-do-tempo',
          '/relatorio-pessoal',
        ],
      },
    ],
  },
  {
    id: 'saude',
    titulo: 'Saúde e conexões',
    chave: 'guidedFlow',
    rotuloAnterior: 'Fluxo guiado',
    destinos: ['/monitoring', '/connect', '/appointments'],
    submenus: [],
  },
  {
    id: 'conta',
    titulo: 'Minha conta',
    destinos: ['/profile', '/planos', '/offline'],
    submenus: [],
  },
  {
    id: 'administracao',
    titulo: 'Administração',
    chave: 'admin',
    rotuloAnterior: 'Administração',
    destinos: ['/admin/dashboard'],
    // As seis áreas da administração (tarefa 142): a mesma divisão aparece
    // no menu da engrenagem e no menu lateral dentro de `/admin`.
    submenus: [
      {
        id: 'pessoas',
        titulo: 'Pessoas',
        icone: UsersRound,
        destinos: ['/admin/users', '/admin/login-social'],
      },
      {
        id: 'financeiro',
        titulo: 'Financeiro',
        icone: CreditCard,
        destinos: ['/admin/plans', '/admin/funil'],
      },
      {
        id: 'conteudo-experiencia',
        titulo: 'Conteúdo e experiência',
        icone: PenLine,
        destinos: [
          '/admin/funcionalidades',
          '/admin/content',
          '/admin/publicacao',
        ],
      },
      {
        id: 'inteligencia-artificial',
        titulo: 'Inteligência artificial',
        icone: Sparkles,
        destinos: [
          '/admin/ai-config',
          '/admin/lyra-verbetes',
          '/admin/exames-medicos',
          '/admin/qualidade',
        ],
      },
      {
        id: 'operacao-dados',
        titulo: 'Operação e dados',
        icone: Database,
        destinos: ['/admin/data-health', '/admin/reports'],
      },
    ],
  },
];

/**
 * Faturamento, fiscal, pagamentos e tokens são abas da visão geral (tarefas
 * 101, 102 e 389). Continuam lá, e a área Financeiro aponta direto para cada aba.
 */
export const ABAS_FINANCEIRAS: {
  href: string;
  aba: string;
  label: string;
  icon: LucideIcon;
}[] = [
  {
    href: '/admin/dashboard?aba=faturamento',
    aba: 'faturamento',
    label: 'Faturamento',
    icon: Receipt,
  },
  {
    href: '/admin/dashboard?aba=fiscal',
    aba: 'fiscal',
    label: 'Registros fiscais',
    icon: Landmark,
  },
  {
    href: '/admin/dashboard?aba=pagamentos',
    aba: 'pagamentos',
    label: 'Meios de pagamento',
    icon: Wallet,
  },
  // Tokens da Lyra: limites, pacotes, saldos e compras (tarefa 389).
  {
    href: '/admin/dashboard?aba=tokens',
    aba: 'tokens',
    label: 'Tokens da Lyra',
    icon: Coins,
  },
];

/** Preserva a ordem personalizada do construtor dentro de cada categoria. */
export function organizarNavegacaoLateral(
  itens: NavigationItem[],
  config?: AppPageConfig
): SecaoLateral[] {
  const usados = new Set<string>();
  const selecionar = (destinos: string[]) =>
    itens.filter((item) => {
      if (!destinos.includes(item.href) || usados.has(item.href)) return false;
      usados.add(item.href);
      return true;
    });
  const secoes = SECOES.map((secao): SecaoLateral => {
    const personalizado =
      secao.chave && config?.sidebar.sectionLabels[secao.chave];
    return {
      id: secao.id,
      titulo:
        personalizado && personalizado !== secao.rotuloAnterior
          ? personalizado
          : secao.titulo,
      itens: selecionar(secao.destinos),
      submenus: secao.submenus
        .map(({ destinos, ...submenu }) => ({
          ...submenu,
          itens: selecionar(destinos),
        }))
        .filter((submenu) => submenu.itens.length > 0),
    };
  });

  // Destinos personalizados não somem por ainda não pertencerem à taxonomia.
  for (const item of itens) {
    if (usados.has(item.href)) continue;
    usados.add(item.href);
    const id = item.adminOnly ? 'administracao' : 'dia-a-dia';
    secoes.find((secao) => secao.id === id)!.itens.push(item);
  }
  const visiveis = secoes.filter(
    (secao) => secao.itens.length > 0 || secao.submenus.length > 0
  );
  // Quem administra encontra o trabalho operacional logo após os atalhos,
  // sem precisar atravessar toda a jornada pessoal em cada acesso.
  const administracao = visiveis.find((secao) => secao.id === 'administracao');
  return administracao
    ? [
        ...visiveis.filter((secao) => secao.id === 'dia-a-dia'),
        administracao,
        ...visiveis.filter(
          (secao) => !['dia-a-dia', 'administracao'].includes(secao.id)
        ),
      ]
    : visiveis;
}

/** A raiz não deve marcar todas as outras páginas como ativas. */
export function destinoLateralAtivo(caminho: string, destino: string): boolean {
  return (
    caminho === destino ||
    (destino !== '/' && caminho.startsWith(`${destino}/`))
  );
}
