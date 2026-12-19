import Link from 'next/link';

import { SimboloILyra } from '@/components/marca/ilyra/SimboloILyra';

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
        <SimboloILyra detalhe="simples" />
      </span>
      <span className={estilo.texto} aria-hidden="true">
        Converse com a Lyra
      </span>
    </Link>
  );
}
