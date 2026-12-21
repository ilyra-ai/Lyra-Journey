'use client';
import { AreaAdministrativa } from '@/components/admin/AreaAdministrativa';
import { ApresentacaoOpcional } from '@/components/apresentacao/ApresentacaoOpcional';
import { EstadoDoDescanso } from '@/components/descanso/EstadoDoDescanso';
import { GrupoFuncionalGate } from '@/components/plataforma/GrupoFuncionalGate';

import type { CSSProperties, ReactNode } from 'react';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';
import { cn } from '@/lib/utils';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { PainelDoFree } from '@/components/convidado/PainelDoFree';
import { useAppBloqueado } from '@/hooks/use-app-bloqueado';
import { MadeWithIlyra } from '@/components/made-with-ilyra';
import { usePathname } from 'next/navigation';
import { recursosDaRota } from '@/lib/plans/rotas';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';
import identidade from '@/components/public/CelestialIdentity.module.css';
import styles from './CelestialNavigation.module.css';

type AppShellProps = {
  children: ReactNode;
  /** Classes extras do `<main>`. */
  className?: string;
  /** Classes do contêiner interno (largura e espaçamento do conteúdo). */
  contentClassName?: string;
  /** Mantém o compositor do chat no viewport e a rolagem nas mensagens. */
  ajustarAoViewport?: boolean;
  /** O painel celestial tem sua própria introdução e assinatura visual. */
  mostrarApresentacao?: boolean;
  mostrarRodape?: boolean;
};

/*
  Estrutura única das páginas autenticadas: sidebar fixa no desktop,
  cabeçalho de 64px, conteúdo com largura máxima e rodapé "feito com".
  Todas as páginas usam este shell, para que o layout não divirja entre
  telas.
*/
export function AppShell({
  children,
  className,
  contentClassName,
  ajustarAoViewport = false,
  mostrarApresentacao = true,
  mostrarRodape = true,
}: AppShellProps) {
  const { config: appConfig } = usePublicSitePageConfig('app');
  const pathname = usePathname();
  const { cardScale, tableScale, buttonScale } = appConfig.sizing;
  // As páginas `/admin` só montam o shell depois de confirmar o papel.
  const administracao = pathname === '/admin' || pathname.startsWith('/admin/');
  const bloqueado = useAppBloqueado();
  const conteudo =
    bloqueado && pathname === '/' ? (
      <PainelDoFree />
    ) : (
      <PlanFeatureGate features={recursosDaRota(pathname)}>
        {children}
      </PlanFeatureGate>
    );
  return (
    <div
      // Escalas do construtor de UI (tarefa 53): cards, tabelas e botões de
      // todas as páginas autenticadas (regras em globals.css).
      className={cn(
        identidade.theme,
        styles.appBackground,
        'lyra-app flex min-h-screen bg-background',
        ajustarAoViewport && 'h-dvh min-h-0 overflow-hidden'
      )}
      style={
        {
          '--lyra-escala-card': String(cardScale),
          '--lyra-escala-tabela': String(tableScale),
          '--lyra-escala-botao': String(buttonScale),
        } as CSSProperties
      }
    >
      <Sidebar />
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          ajustarAoViewport && 'min-h-0'
        )}
      >
        <Header />
        <main
          id="conteudo-principal"
          className={cn(
            'min-w-0 flex-1',
            // `relative` faz a área que rola conter os elementos absolutos
            // (textos só para leitor de tela); sem ele vazavam e esticavam a
            // página, mostrando uma faixa vazia no fim (tarefa 387).
            ajustarAoViewport &&
              'relative flex min-h-0 flex-col overflow-y-auto',
            className
          )}
        >
          <div
            className={cn(
              'section-shell flex flex-col gap-6 py-6 md:py-8',
              ajustarAoViewport && 'min-h-0 flex-1 max-w-none',
              contentClassName
            )}
          >
            {mostrarApresentacao && !administracao && !bloqueado ? (
              <ApresentacaoOpcional />
            ) : null}
            {bloqueado ? null : (
              <GrupoFuncionalGate grupos={['lembretes_descanso']}>
                <EstadoDoDescanso />
              </GrupoFuncionalGate>
            )}
            {administracao ? (
              <AreaAdministrativa>{conteudo}</AreaAdministrativa>
            ) : (
              conteudo
            )}
          </div>
        </main>
        {mostrarRodape ? <MadeWithIlyra /> : null}
      </div>
    </div>
  );
}
