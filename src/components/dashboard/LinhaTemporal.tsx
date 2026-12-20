import Image from 'next/image';

import type { DiaDoPainel } from '@/lib/painel/lua-da-semana';

import { arteDoTema } from './temas-do-dia';
import styles from './LinhaTemporal.module.css';

const CURTA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const COMPLETA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Os próximos sete dias, ao lado da Lua da semana (tarefa 304). */
export function LinhaTemporal({
  dias,
  temaDeHoje,
  onAbrir,
}: {
  dias: DiaDoPainel[];
  temaDeHoje?: string;
  onAbrir: (dia: DiaDoPainel) => void;
}) {
  return (
    <>
      <p className={styles.dica}>
        Seu mapa nos próximos 7 dias. Toque em uma data para ver a leitura.
      </p>
      <ol className={styles.linha}>
        {dias.map((item, indice) => {
          const data = new Date(`${item.data}T12:00:00Z`);
          const tema =
            (indice === 0 ? temaDeHoje : undefined) ??
            item.dia?.pessoal?.tara.tema;
          const arte = arteDoTema(tema);
          const titulo = tema ?? item.dia?.yoga.nome ?? 'Leitura do dia';
          return (
            <li key={item.data}>
              <button
                type="button"
                className={styles.dia}
                aria-current={indice === 0 ? 'date' : undefined}
                aria-label={`Abrir a leitura de ${COMPLETA.format(data)}: ${titulo}`}
                onClick={() => onAbrir(item)}
              >
                <span className={styles.arte}>
                  {arte ? <Image src={arte} alt="" sizes="64px" /> : null}
                </span>
                <span className={styles.tema}>{titulo}</span>
                <span className={styles.marca} aria-hidden="true" />
                <time dateTime={item.data}>
                  {indice === 0
                    ? `Hoje ${data.getUTCDate()}`
                    : CURTA.format(data).replace(/[.,]/g, '')}
                </time>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
