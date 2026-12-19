'use client';

import { CeuAvancado } from '@/components/inovacoes/CeuAvancado';
import { AppShell } from '@/components/layout/AppShell';
import { SplashScreen } from '@/components/SplashScreen';
import { useAuth } from '@/context/AuthContext';

export default function InovacoesPage() {
  const { session } = useAuth();
  if (session === undefined) return <SplashScreen />;
  // O AuthContext redireciona quando não há sessão.
  if (!session) return null;
  return (
    <AppShell>
      <CeuAvancado />
    </AppShell>
  );
}
