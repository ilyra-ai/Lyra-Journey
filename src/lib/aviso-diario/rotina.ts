import { registrarErroInterno } from '@/lib/observability/log-seguro';

import { enviarAvisosDoDia } from './servico';

const INTERVALO_MS = 60_000;

type EstadoGlobal = typeof globalThis & {
  __lyraRotinaDoAviso?: NodeJS.Timeout;
};

/** Confere a cada minuto quem escolheu ser avisado agora (tarefa 263). */
export function iniciarRotinaDoAviso() {
  const estado = globalThis as EstadoGlobal;
  if (estado.__lyraRotinaDoAviso) return;
  let executando = false;
  const timer = setInterval(async () => {
    if (executando) return;
    executando = true;
    try {
      await enviarAvisosDoDia();
    } catch (erro) {
      registrarErroInterno('aviso-diario:rotina', erro);
    } finally {
      executando = false;
    }
  }, INTERVALO_MS);
  timer.unref();
  estado.__lyraRotinaDoAviso = timer;
}
