import { queryRows } from '@/lib/mysql/pool';

/** Áreas do menu da administração que podem ter algo esperando ação. */
export type AreaDaPendencia =
  'financeiro' | 'conteudo-experiencia' | 'inteligencia-artificial';

export interface Pendencia {
  chave: string;
  area: AreaDaPendencia;
  quantidade: number;
  /** Frase curta, já com o número, para a lista "Pede a sua atenção". */
  titulo: string;
  /** Página onde o administrador resolve a pendência. */
  href: string;
}

export interface PendenciasDoAdmin {
  pendencias: Pendencia[];
  porArea: Partial<Record<AreaDaPendencia, number>>;
  consultadoEm: string;
}

type Contagens = {
  verbetes: number | string;
  exames: number | string;
  webhooks: number | string;
  conciliacao: number | string;
  atraso: number | string;
  rascunhos: number | string;
};

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

/*
  Só entram situações que pedem uma ação do administrador e que existem no
  banco. Cada contagem vem de uma tabela real; nenhuma é estimada. A consulta
  devolve apenas números: nenhum dado pessoal ou de saúde sai daqui.
*/
const CONSULTA = `
  SELECT
    (SELECT COUNT(*) FROM lyra_verbetes_gerados WHERE status = 'pendente') AS verbetes,
    (SELECT COUNT(*) FROM prevencao_propostas WHERE situacao = 'pendente') AS exames,
    (SELECT COUNT(*) FROM billing_webhook_events WHERE status = 'error') AS webhooks,
    (SELECT COUNT(*) FROM billing_invoice_records WHERE needs_reconciliation = 1) AS conciliacao,
    (SELECT COUNT(*) FROM user_subscriptions
      WHERE status = 'past_due' AND ended_at IS NULL) AS atraso,
    (SELECT COUNT(*) FROM site_page_configs
      WHERE draft_config IS NOT NULL
        AND NOT (draft_config <=> published_config)) AS rascunhos
`;

export function montarPendencias(
  contagens: Contagens,
  agora: Date
): PendenciasDoAdmin {
  const n = (valor: number | string) => Number(valor) || 0;
  const todas: Pendencia[] = [
    {
      chave: 'webhooks-com-erro',
      area: 'financeiro',
      quantidade: n(contagens.webhooks),
      titulo: plural(
        n(contagens.webhooks),
        'aviso da Stripe falhou ao processar',
        'avisos da Stripe falharam ao processar'
      ),
      href: '/admin/dashboard?aba=pagamentos',
    },
    {
      chave: 'pagamentos-em-atraso',
      area: 'financeiro',
      quantidade: n(contagens.atraso),
      titulo: plural(
        n(contagens.atraso),
        'assinatura com pagamento em atraso',
        'assinaturas com pagamento em atraso'
      ),
      href: '/admin/dashboard?aba=faturamento',
    },
    {
      chave: 'faturas-a-conciliar',
      area: 'financeiro',
      quantidade: n(contagens.conciliacao),
      titulo: plural(
        n(contagens.conciliacao),
        'fatura pede conciliação',
        'faturas pedem conciliação'
      ),
      href: '/admin/dashboard?aba=faturamento',
    },
    {
      chave: 'rascunhos-sem-publicar',
      area: 'conteudo-experiencia',
      quantidade: n(contagens.rascunhos),
      titulo: plural(
        n(contagens.rascunhos),
        'página com rascunho sem publicar',
        'páginas com rascunho sem publicar'
      ),
      href: '/admin/publicacao',
    },
    {
      chave: 'verbetes-pendentes',
      area: 'inteligencia-artificial',
      quantidade: n(contagens.verbetes),
      titulo: plural(
        n(contagens.verbetes),
        'verbete da Lyra espera aprovação',
        'verbetes da Lyra esperam aprovação'
      ),
      href: '/admin/lyra-verbetes',
    },
    {
      chave: 'exames-pendentes',
      area: 'inteligencia-artificial',
      quantidade: n(contagens.exames),
      titulo: plural(
        n(contagens.exames),
        'proposta de exame espera revisão',
        'propostas de exames esperam revisão'
      ),
      href: '/admin/exames-medicos',
    },
  ];
  const pendencias = todas.filter((p) => p.quantidade > 0);
  const porArea: PendenciasDoAdmin['porArea'] = {};
  for (const p of pendencias)
    porArea[p.area] = (porArea[p.area] ?? 0) + p.quantidade;
  return { pendencias, porArea, consultadoEm: agora.toISOString() };
}

export async function lerPendenciasDoAdmin(): Promise<PendenciasDoAdmin> {
  const [linha] = await queryRows<Contagens>(CONSULTA);
  return montarPendencias(linha, new Date());
}
