import { requireServerSession } from '@/lib/mysql/server-auth';
import { requireFeatureEnabled } from '@/lib/plans/service';

/**
 * Sessão de quem tem o app aberto no plano (tarefa 282). Para as rotas que
 * não pertencem a um recurso próprio da matriz: sem isto, o perfil Free
 * alcançaria pela API o que a tela mostra com cadeado.
 */
export async function requireAppSession() {
  const sessao = await requireServerSession();
  await requireFeatureEnabled(sessao, 'dashboard_access');
  return sessao;
}
