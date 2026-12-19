import { Lock } from 'lucide-react';

/**
 * Cadeado dos itens que o convidado e o perfil Free veem, mas ainda não
 * abrem (tarefas 269 e 282). O item continua sendo um link, para os planos,
 * e o leitor de tela anuncia o bloqueio.
 */
export function ItemBloqueado() {
  return (
    <>
      <Lock className="ml-auto size-4 shrink-0 opacity-70" aria-hidden="true" />
      <span className="sr-only">(bloqueado: abre os planos)</span>
    </>
  );
}
