import navegacao from '@/components/layout/CelestialNavigation.module.css';
import { OnboardingForm } from '@/components/onboarding/onboarding-form';
import styles from '@/components/onboarding/Onboarding.module.css';
import { CelestialBrand } from '@/components/public/CelestialBrand';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { ThemeToggleButton } from '@/components/theme/ThemeControls';
import { METADADOS_FORA_DO_MENU } from '@/lib/metadados/pagina';
import { cn } from '@/lib/utils';

export const metadata = METADADOS_FORA_DO_MENU.onboarding;

/** A moldura é a mesma do app (tarefa 267): fundo, fontes e os dois temas. */
export default function OnboardingPage() {
  return (
    <div
      className={cn(
        identidade.theme,
        navegacao.appBackground,
        'lyra-app flex min-h-dvh flex-col'
      )}
    >
      <header className={styles.topo}>
        <div className={styles.marca}>
          <CelestialBrand />
        </div>
        <ThemeToggleButton className={navegacao.iconButton} />
      </header>
      <main id="conteudo-principal" className={styles.conteudo}>
        {/* Título da página para leitores de tela; cada etapa tem o próprio
            título visível. */}
        <h1 className="sr-only">Configuração inicial do seu perfil</h1>
        <OnboardingForm />
      </main>
    </div>
  );
}
