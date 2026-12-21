import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { DESENHO_DO_LOGO as LOGO } from '@/components/marca/ilyra/desenho';

import estilo from './BotaoDaLyra.module.css';

/**
 * Atalho flutuante para a conversa com a Lyra (tarefa 251): leva à página
 * /chat, onde ficam o histórico, os anexos e as conversas salvas. Menor e
 * mais discreto que o antigo painel flutuante; no celular mostra só o
 * símbolo, com o nome acessível.
 */
export function BotaoDaLyra() {
  return (
    <Link
      href="/chat"
      className={estilo.botao}
      aria-label="Converse com a Lyra"
      prefetch={false}
    >
      <span className={estilo.icone} aria-hidden="true">
        {/* O "i" do logo com Vega no lugar do pingo, como no anexo. */}
        <svg viewBox="-32 4 148 148">
          <circle
            cx={LOGO.brilho[0]}
            cy={LOGO.brilho[1]}
            r={LOGO.brilho[2] * 0.62}
            className={estilo.brilho}
          />
          <path d={LOGO.vega} fill="currentColor" />
          <path d={LOGO.i} fill="currentColor" />
        </svg>
      </span>
      {/* Pílula do anexo da tarefa 317: título, linha de apoio e seta. */}
      <span className={estilo.texto} aria-hidden="true">
        <span className={estilo.titulo}>Converse com a Lyra</span>
        <span className={estilo.apoio}>
          <span className={estilo.estrela}>✦</span> Sua guia astrológica
        </span>
      </span>
      <ChevronRight className={estilo.seta} aria-hidden="true" />
    </Link>
  );
}
