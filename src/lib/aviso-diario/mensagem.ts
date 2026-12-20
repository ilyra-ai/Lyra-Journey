import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import { lerHoje } from '@/lib/painel/leitura-de-hoje';

export interface MensagemDoAviso {
  titulo: string;
  corpo: string;
}

export const MENSAGEM_GERAL: MensagemDoAviso = {
  titulo: 'Seu dia já está pronto',
  corpo: 'Abra a iLyra para ver a leitura de hoje.',
};

/** Só o céu do dia: aparece na tela bloqueada, então nada pessoal. */
export function mensagemDoDia(
  painel: PainelCelestial,
  agora = new Date()
): MensagemDoAviso {
  const signo = painel.dias[0]?.dia?.signoDaLua;
  const leitura = lerHoje(painel, agora);
  if (!signo || !leitura) return MENSAGEM_GERAL;
  const ontem = painel.diasAnteriores.at(-1)?.dia?.signoDaLua;
  return {
    titulo:
      ontem && ontem !== signo
        ? `A Lua entrou em ${signo}`
        : `A Lua segue em ${signo}`,
    corpo: `${leitura.titulo}. Seu dia já está pronto.`,
  };
}
