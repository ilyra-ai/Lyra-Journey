'use client';

import Link from 'next/link';

import navegacao from '@/components/layout/CelestialNavigation.module.css';
import { MadeWithIlyra } from '@/components/made-with-ilyra';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { CabecalhoDoConvidado } from './CabecalhoDoConvidado';
import { CADASTRO, DESTINO_DOS_PLANOS } from './destinos';
import { LeituraDoConvidado } from './LeituraDoConvidado';
import styles from './PainelDoConvidado.module.css';
import { VitrineDoApp } from './VitrineDoApp';

/**
 * O app em modo convidado (tarefa 269): abre direto, sem pop-up e sem conta.
 * A leitura do Sol é de verdade e gratuita; o resto aparece com cadeado e
 * leva aos planos. Sem sessão, toda API do app já recusa o convidado.
 */
export function PainelDoConvidado() {
  return (
    <div
      className={cn(
        identidade.theme,
        navegacao.appBackground,
        'lyra-app flex min-h-screen flex-col'
      )}
    >
      <CabecalhoDoConvidado />
      <main id="conteudo-principal" className={styles.conteudo}>
        <VitrineDoApp
          modo="Modo convidado"
          titulo="Dê uma volta pelo seu céu"
          texto="Comece pelo seu Sol, grátis. Tudo o que tem cadeado abre quando você escolhe um plano."
          destinoDosPlanos={DESTINO_DOS_PLANOS}
          segundaAcao={
            <Link
              href={CADASTRO}
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
            >
              Criar conta
            </Link>
          }
          leitura={<LeituraDoConvidado />}
        />
      </main>
      <MadeWithIlyra />
    </div>
  );
}
