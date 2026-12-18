'use client';

import { AppShell } from '@/components/layout/AppShell';
import { AccessDenied } from '@/components/layout/AccessDenied';
import { PageIntro } from '@/components/layout/PageIntro';
import { useAuth } from '@/context/AuthContext';
import { SplashScreen } from '@/components/SplashScreen';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { ControlesFuncionais } from '@/components/admin/ControlesFuncionais';

/** Interruptores dos grupos de funções, fora da visão geral (tarefa 142). */
export default function AdminFuncionalidadesPage() {
  const { session } = useAuth();
  const isAdmin = useIsAdmin();

  if (session === undefined) {
    return <SplashScreen />;
  }

  if (!session || !isAdmin) {
    return <AccessDenied />;
  }

  return (
    <AppShell>
      <PageIntro
        title="Funcionalidades do app"
        description="O que fica ligado ou desligado para todas as pessoas, inclusive no seu uso pessoal."
      />
      <ControlesFuncionais />
    </AppShell>
  );
}
