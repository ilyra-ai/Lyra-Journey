import { isPlanFeatureEnabled } from '@/lib/plans/access';
import { caminhoAtivo } from '@/lib/plataforma/grupos';
import type {
  AccountSubscriptionSummary,
  PlanFeatureKey,
} from '@/types/subscription';

/**
 * Recursos do plano que cada página do app exige. Uma página só aparece
 * (menu lateral, menu do celular, busca Ctrl K, atalhos, botões e avisos que
 * levam a ela) quando TODOS os recursos listados estão habilitados no plano
 * vigente. Páginas fora desta lista não dependem do plano. O Perfil reúne a assinatura e os direitos do
 * titular da LGPD e por isso fica sempre acessível.
 *
 * As APIs continuam recusando com 403 o que o plano não inclui; esta lista
 * apenas evita mostrar à pessoa o que ela não pode usar.
 */
export const RECURSOS_DA_ROTA: Readonly<
  Record<string, readonly PlanFeatureKey[]>
> = {
  '/': ['dashboard_access'],
  '/dia': ['vedic_insights'],
  '/inovacoes': ['vedic_insights'],
  '/futuros': ['vedic_insights'],
  '/conexoes': ['vedic_insights'],
  '/semana': ['weekly_review', 'vedic_insights'],
  // Sem recurso próprio na matriz: abrem junto com o app (tarefa 282).
  '/foco': ['dashboard_access'],
  '/descanso': ['dashboard_access'],
  '/respiracao': ['guided_breathing'],
  '/meditacoes': ['guided_breathing'],
  '/lembretes': ['personal_notifications'],
  '/rotinas': ['personal_habits'],
  '/acontecimentos': ['daily_checkin'],
  '/relatorio-pessoal': ['metrics_history_days'],
  '/experiencias': ['personal_habits', 'metrics_history_days'],
  '/acompanhamentos': ['wellbeing_assessments', 'metrics_history_days'],
  '/linha-do-tempo': ['metrics_history_days'],
  '/alimentacao': ['daily_checkin', 'metrics_history_days'],
  '/plan': ['ai_plan_generations'],
  '/goals': ['goal_progress_tracking'],
  // Toda consulta pertence a um profissional cadastrado na mesma página.
  '/appointments': ['appointments_active', 'professionals_total'],
  '/monitoring': ['realtime_monitoring'],
  '/chat': ['ai_chat_messages'],
  '/connect': ['wearable_bluetooth_connection'],
};

/**
 * Páginas que só o administrador usa (tarefa 268). Saem dos menus, da busca e
 * dos atalhos das outras pessoas; o proxy não entrega a página e as rotas de
 * API exclusivas delas exigem `requireAdminSession`. O administrador vê só os
 * próprios dados. A "Lua da semana" do Painel é outra função e continua
 * para todos. A Alma Gêmea (/conexoes) saiu desta lista na tarefa 375 e
 * segue só o recurso do mapa natal do plano.
 */
export const ROTAS_SO_DO_ADMINISTRADOR: readonly string[] = [
  '/linha-do-tempo',
  '/relatorio-pessoal',
];

export function rotaSoDoAdministrador(href: string): boolean {
  const caminho = caminhoDe(href);
  return ROTAS_SO_DO_ADMINISTRADOR.some(
    (rota) => caminho === rota || caminho.startsWith(`${rota}/`)
  );
}

/** Caminho sem consulta (`?`) nem âncora (`#`). */
function caminhoDe(href: string) {
  return href.split(/[?#]/, 1)[0] || '/';
}

/** As páginas de cada mapa (`/mapas/<tipo>`, tarefa 309) usam o mapa natal. */
const RECURSOS_DOS_MAPAS: readonly PlanFeatureKey[] = ['vedic_insights'];

export function recursosDaRota(href: string): readonly PlanFeatureKey[] {
  const caminho = caminhoDe(href);
  if (caminho.startsWith('/mapas/')) return RECURSOS_DOS_MAPAS;
  return RECURSOS_DA_ROTA[caminho] ?? [];
}

/**
 * Diz se a página pode ser oferecida à pessoa.
 * - Administradores veem tudo.
 * - Páginas sem recurso associado estão sempre liberadas.
 * - Com o plano ainda carregando (`null`), páginas que dependem dele ficam
 *   ocultas: assim nada aparece e depois some.
 */
export function rotaLiberadaNoPlano(
  href: string,
  assinatura: AccountSubscriptionSummary | null,
  administrador: boolean
): boolean {
  if (!caminhoAtivo(href, assinatura?.gruposFuncionais)) return false;
  if (administrador) {
    return true;
  }
  if (rotaSoDoAdministrador(href)) {
    return false;
  }
  const recursos = recursosDaRota(href);
  if (recursos.length === 0) {
    return true;
  }
  return recursos.every((recurso) => isPlanFeatureEnabled(assinatura, recurso));
}
