'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

import navegacao from '@/components/layout/CelestialNavigation.module.css';
import { MenuDoParentesco } from '@/components/layout/MenuDoParentesco';
import { MenuDosMapas } from '@/components/layout/MenuDosMapas';
import { MobileSidebar } from '@/components/layout/MobileSidebar';
import { navegacaoDoConvidado } from '@/components/layout/navigation';
import { CelestialBrand } from '@/components/public/CelestialBrand';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { ThemeToggleButton } from '@/components/theme/ThemeControls';
import { buttonVariants } from '@/components/ui/button';
import { usePublicSitePageConfig } from '@/hooks/use-public-site-page-config';
import { ROTA_DO_CONVIDADO } from '@/lib/auth/destino-de-acesso';
import { scaleRem } from '@/lib/site-page-config/runtime';
import { cn } from '@/lib/utils';

import { DESTINO_DOS_PLANOS } from './destinos';

/** Os mesmos itens do menu principal de quem assina, na mesma ordem. */
const PRINCIPAIS = ['/', '/chat', '/futuros'];

/**
 * Cabeçalho do app em modo convidado (tarefa 269): os mesmos menus de quem
 * assina, visíveis e com cadeado. Só o Painel está aberto.
 */
export function CabecalhoDoConvidado() {
  const { config } = usePublicSitePageConfig('app');
  const router = useRouter();
  const itens = navegacaoDoConvidado(config);
  const principais = PRINCIPAIS.flatMap((href) => {
    const item = itens.find((candidato) => candidato.href === href);
    return item ? [item] : [];
  });

  return (
    <header className={cn(identidade.theme, navegacao.header)}>
      <div className={navegacao.inner}>
        <Link
          href="/"
          className={navegacao.brandLink}
          aria-label="iLyra: página inicial"
        >
          <CelestialBrand />
        </Link>
        <nav
          aria-label="Navegação principal"
          className={navegacao.primary}
          style={{ fontSize: scaleRem(0.9, config.typography.navLabel) }}
        >
          {principais.map((item) => (
            <Fragment key={item.href}>
              {item.href === '/' ? (
                <Link
                  href={ROTA_DO_CONVIDADO}
                  aria-current="page"
                  className={navegacao.primaryLink}
                >
                  {item.label}
                </Link>
              ) : (
                <Link
                  href={DESTINO_DOS_PLANOS}
                  className={navegacao.primaryLink}
                >
                  {item.label}
                  <Lock
                    className="ml-1.5 size-3.5 opacity-70"
                    aria-hidden="true"
                  />
                  <span className="sr-only">(bloqueado: abre os planos)</span>
                </Link>
              )}
              {item.href === '/chat' ? (
                <>
                  <MenuDosMapas destinoBloqueado={DESTINO_DOS_PLANOS} />
                  <MenuDoParentesco destinoBloqueado={DESTINO_DOS_PLANOS} />
                </>
              ) : null}
            </Fragment>
          ))}
          <Link href={DESTINO_DOS_PLANOS} className={navegacao.primaryLink}>
            Planos
          </Link>
        </nav>
        <div className={navegacao.actions}>
          <MobileSidebar
            aoAbrirPlanos={() => router.push(DESTINO_DOS_PLANOS)}
            destinoBloqueado={DESTINO_DOS_PLANOS}
          />
          <ThemeToggleButton className={navegacao.iconButton} />
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Entrar
          </Link>
        </div>
      </div>
    </header>
  );
}
