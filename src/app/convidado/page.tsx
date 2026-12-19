import { PainelDoConvidado } from '@/components/convidado/PainelDoConvidado';
import { METADADOS_FORA_DO_MENU } from '@/lib/metadados/pagina';

export const metadata = METADADOS_FORA_DO_MENU.convidado;

export default function Page() {
  return <PainelDoConvidado />;
}
