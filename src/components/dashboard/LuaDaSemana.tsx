import Image from 'next/image';

import type {
  DiaDaLua,
  DiaDoPainel,
  LuaDaSemana as Semana,
} from '@/lib/painel/lua-da-semana';
import { cn } from '@/lib/utils';

import { arteDoTema } from './temas-do-dia';
import styles from './LuaDaSemana.module.css';

const SEMANA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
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

function Lua({ diaLunar, sul }: { diaLunar: number; sul: boolean }) {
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

function nomeDaFase(dia: DiaDaLua) {
  return dia.fase ? `Lua ${dia.fase.toLocaleLowerCase('pt-BR')}` : '';
}

/** Calendário da semana: a fase de cada dia; a leitura dos
 * próximos abre na Linha temporal (tarefas 260 e 304). */
export function LuaDaSemana({
  semana,
  temaDeHoje,
  onAbrir,
}: {
  semana: Semana;
  temaDeHoje?: string;
  onAbrir: (dia: DiaDoPainel) => void;
}) {
  return (
    <>
      <p className={styles.dica}>
        A fase da Lua em cada dia. A leitura dos próximos está na linha
        temporal.
      </p>
      <ol className={styles.semana}>
        {semana.dias.map((dia) => {
          const data = new Date(`${dia.data}T12:00:00Z`);
          const lua =
            dia.diaLunar === null ? null : (
              <Lua diaLunar={dia.diaLunar} sul={semana.sul} />
            );
          const cabecalho = (
            <time dateTime={dia.data}>
              {dia.momento === 'hoje'
                ? 'Hoje'
                : SEMANA.format(data).replace('.', '')}{' '}
              {data.getUTCDate()}
            </time>
          );
          if (dia.momento === 'futuro')
            return (
              <li key={dia.data} className={cn(styles.dia, styles.futuro)}>
                {cabecalho}
                <span className={styles.neblina}>{lua}</span>
                <span className={styles.fase}>
                  {dia.fase ? <span className="sr-only">Lua </span> : null}
                  {dia.fase}
                </span>
                <span className="sr-only">
                  . A leitura deste dia está na linha temporal.
                </span>
              </li>
            );
          const tema =
            (dia.momento === 'hoje' ? temaDeHoje : undefined) ??
            dia.dia.dia?.pessoal?.tara.tema;
          const arte = arteDoTema(tema);
          return (
            <li key={dia.data}>
              <button
                type="button"
                className={cn(
                  styles.dia,
                  styles.aberto,
                  dia.momento === 'hoje' && styles.hoje
                )}
                aria-current={dia.momento === 'hoje' ? 'date' : undefined}
                aria-label={`Abrir a leitura de ${COMPLETA.format(data)}: ${[tema, nomeDaFase(dia)].filter(Boolean).join(', ')}`}
                onClick={() => onAbrir(dia.dia)}
              >
                {cabecalho}
                {arte ? (
                  <Image src={arte} alt="" sizes="90px" />
                ) : (
                  <span className={styles.neblina}>{lua}</span>
                )}
                <span className={styles.tema}>{tema ?? 'Leitura do dia'}</span>
                <span className={styles.fase}>
                  {arte ? lua : null}
                  {dia.fase}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
