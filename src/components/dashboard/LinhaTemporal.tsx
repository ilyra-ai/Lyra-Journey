import { MousePointerClick } from 'lucide-react';
import Image from 'next/image';

import type { DiaDoPainel } from '@/lib/painel/lua-da-semana';

import { arteDoTema } from './temas-do-dia';
import styles from './LinhaTemporal.module.css';

const DIA_E_MES = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const COMPLETA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/**
 * Os próximos sete dias (tarefa 304), no desenho do anexo da tarefa 320:
 * cartões de vidro com a arte do tema por cima, um fio dourado em onda que
 * passa pelas datas e o dia de hoje em destaque.
 */
export function LinhaTemporal({
  tituloId,
  dias,
  temaDeHoje,
  onAbrir,
}: {
  tituloId: string;
  dias: DiaDoPainel[];
  temaDeHoje?: string;
  onAbrir: (dia: DiaDoPainel) => void;
}) {
  return (
    <>
      <div className={styles.cabecalho}>
        <h2 id={tituloId}>
          <span className={styles.brilho} aria-hidden="true">
            ✦
          </span>
          Linha temporal
          <small>· Seu mapa nos próximos 7 dias</small>
        </h2>
        <span className={styles.dica}>
          <MousePointerClick aria-hidden="true" /> Clique na data
        </span>
      </div>
      <ol className={styles.linha}>
        {dias.map((item, indice) => {
          const data = new Date(`${item.data}T12:00:00Z`);
          const tema =
            (indice === 0 ? temaDeHoje : undefined) ??
            item.dia?.pessoal?.tara.tema;
          const arte = arteDoTema(tema);
          const titulo = tema ?? item.dia?.yoga.nome ?? 'Leitura do dia';
          const quando = DIA_E_MES.format(data);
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
                  {arte ? <Image src={arte} alt="" sizes="72px" /> : null}
                </span>
                <span className={styles.tema}>{titulo}</span>
                <span className={styles.fio} aria-hidden="true">
                  {indice < dias.length - 1 ? (
                    <>
                      {/* Trecho em onda até a data seguinte; alterna para
                          cima e para baixo. */}
                      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
                        <path
                          d={`M0 20Q50 ${indice % 2 ? 34 : 6} 100 20`}
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      <span
                        className={styles.estrela}
                        data-lado={indice % 2 ? 'baixo' : 'cima'}
                      >
                        ✦
                      </span>
                    </>
                  ) : null}
                  <span className={styles.marca} />
                </span>
                {/* "Hoje" em cima e a data embaixo: cabe no cartão estreito. */}
                <time dateTime={item.data}>
                  {indice === 0 ? <strong>Hoje</strong> : null}
                  {quando}
                </time>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
