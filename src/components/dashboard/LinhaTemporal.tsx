import { MousePointerClick } from 'lucide-react';
import Image from 'next/image';

import { faseDaLua } from '@/lib/astrology/fase-da-lua';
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

const RAIO = 10;

/** A parte iluminada da Lua no dia lunar (0 a 29), 12 graus por dia. */
function parteIluminada(diaLunar: number) {
  const cosseno = Math.cos(((diaLunar + 0.5) * 12 * Math.PI) / 180);
  const largura = Math.abs(cosseno * RAIO).toFixed(2);
  return `M0 ${-RAIO}A${RAIO} ${RAIO} 0 0 1 0 ${RAIO}A${largura} ${RAIO} 0 0 ${cosseno > 0 ? 0 : 1} 0 ${-RAIO}Z`;
}

/**
 * Quanto da Lua aparece iluminado no dia lunar (0 a 100). Perto da cheia as
 * fases ficam parecidas no desenho pequeno; o número deixa cada dia distinto.
 */
export function iluminacao(diaLunar: number) {
  const angulo = ((diaLunar + 0.5) * 12 * Math.PI) / 180;
  return Math.round(((1 - Math.cos(angulo)) / 2) * 100);
}

/** A Lua do dia (vinda da antiga Lua da semana, tarefa 260). */
function DesenhoDaLua({ diaLunar, sul }: { diaLunar: number; sul: boolean }) {
  // À direita na crescente; a minguante e o hemisfério sul invertem o lado.
  const espelhada = diaLunar >= 15 !== sul;
  return (
    <svg className={styles.lua} viewBox="-11 -11 22 22" aria-hidden="true">
      <circle r={RAIO} className={styles.sombra} />
      <path
        d={parteIluminada(diaLunar)}
        className={styles.luz}
        transform={espelhada ? 'scale(-1 1)' : undefined}
      />
    </svg>
  );
}

/**
 * Os próximos sete dias (tarefa 304), no desenho do anexo da tarefa 320:
 * cartões de vidro com a arte do tema por cima, um fio dourado em onda que
 * passa pelas datas e o dia de hoje em destaque. Desde a tarefa 334 cada
 * dia traz também a fase da Lua: a Lua da semana virou parte deste cartão.
 */
export function LinhaTemporal({
  tituloId,
  dias,
  temaDeHoje,
  sul = true,
  onAbrir,
}: {
  tituloId: string;
  dias: DiaDoPainel[];
  temaDeHoje?: string;
  /** No hemisfério sul o lado iluminado da Lua aparece invertido. */
  sul?: boolean;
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
          <small>· Seu mapa e a Lua nos próximos 7 dias</small>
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
          const fase = item.dia ? faseDaLua(item.dia.tithi) : null;
          const diaLunar = item.dia ? item.dia.tithi.indice : null;
          return (
            <li key={item.data}>
              <button
                type="button"
                className={styles.dia}
                aria-current={indice === 0 ? 'date' : undefined}
                aria-label={`${indice === 0 ? 'Abrir a leitura de' : 'Ver a prévia de'} ${COMPLETA.format(data)}: ${[titulo, fase ? `Lua ${fase.toLocaleLowerCase('pt-BR')}${diaLunar === null ? '' : `, ${iluminacao(diaLunar)}% iluminada`}` : null].filter(Boolean).join(', ')}`}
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
                {fase ? (
                  <span className={styles.fase}>
                    {diaLunar === null ? null : (
                      <DesenhoDaLua diaLunar={diaLunar} sul={sul} />
                    )}
                    <span className={styles.nomeDaFase}>
                      {fase}
                      {diaLunar === null ? null : (
                        <small>{iluminacao(diaLunar)}% iluminada</small>
                      )}
                    </span>
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
