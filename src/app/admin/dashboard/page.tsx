'use client';

import { AppShell } from '@/components/layout/AppShell';
import { AccessDenied } from '@/components/layout/AccessDenied';
import { PageIntro } from '@/components/layout/PageIntro';
import { useAuth } from '@/context/AuthContext';
import { SplashScreen } from '@/components/SplashScreen';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { AdminDashboardContent } from '@/components/admin/AdminDashboardContent';
import { PedeSuaAtencao } from '@/components/admin/PedeSuaAtencao';

export default function AdminDashboardPage() {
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
        title="Visão geral"
        description="O que mudou na plataforma e o que pede a sua atenção."
      />
      <PedeSuaAtencao />
      <AdminDashboardContent />
    </AppShell>
  );
}
