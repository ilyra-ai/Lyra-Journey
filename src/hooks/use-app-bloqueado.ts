'use client';

import { useAccountSubscription } from '@/hooks/use-account-subscription';
import { useIsAdmin } from '@/hooks/use-is-admin';
import { appBloqueadoNoPlano } from '@/lib/plans/access';

/** Verdadeiro no perfil Free: menus com cadeado e painel de apresentação. */
export function useAppBloqueado() {
  const { data } = useAccountSubscription();
  const administrador = useIsAdmin();
  return !administrador && appBloqueadoNoPlano(data);
}
