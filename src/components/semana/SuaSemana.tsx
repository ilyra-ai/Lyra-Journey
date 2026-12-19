'use client';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarRange,
  Info,
  MoonStar,
  Target,
  TriangleAlert,
} from 'lucide-react';

import { PageIntro } from '@/components/layout/PageIntro';
import { BotaoRegistroDoDia } from '@/components/metricas/RegistroDoDia';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRotaLiberada } from '@/hooks/use-rota-liberada';
import { useSemana } from '@/hooks/use-semana';
import {
  formatarSono,
  MINIMO_POR_GRUPO,
  praticaDoDia,
} from '@/lib/semana/analise';
import type { SemanaDaPessoa } from '@/lib/semana/servico';
import { cn } from '@/lib/utils';

import { DiasDaSemana } from './DiasDaSemana';
import { GraficoDaSemana, rotuloDoDia } from './GraficoDaSemana';
import styles from './Semana.module.css';

/**
 * Página "Semanal", antes "Sua semana" (tarefas 44 e 271): retrospectiva dos últimos 7 dias com
 * prontidão, sono, prática, reflexões, metas e o céu de cada dia, e só as
 * percepções que os registros da pessoa sustentam. Desde a tarefa 50 abre
 * com a leitura da semana pelo motor da Lyra (a que passou e a que vem, pelo
 * mapa da pessoa), que existe mesmo sem registros, e cada cartão vazio diz o
 * que falta e leva à ação.
 */

function primeiraMaiuscula(texto: string) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function variacao(valor: number | null, formatar: (v: number) => string) {
  if (valor === null || valor === 0) return null;
  return `${valor > 0 ? '+' : '−'}${formatar(Math.abs(valor))} vs. semana anterior`;
}

function Indicador({
  rotulo,
  valor,
  unidade,
  nota,
}: {
  rotulo: string;
  valor: string;
  unidade?: string;
  nota?: string | null;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
        {valor}
        {unidade ? (
          <>
            {' '}
            <span className="text-sm font-normal text-muted-foreground">
              {unidade}
            </span>
          </>
        ) : null}
      </dd>
      {nota ? (
        <dd className="mt-0.5 text-xs text-muted-foreground">{nota}</dd>
      ) : null}
    </div>
  );
}

/** Aviso de cartão vazio: o que falta e a ação que resolve. */
function SemDados({
  children,
  acao,
}: {
  children: React.ReactNode;
  acao?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-background/60 p-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {children}
      </p>
      {acao}
    </div>
  );
}

function LeituraDaSemanaSecao({ semana }: { semana: SemanaDaPessoa }) {
  const { leitura } = semana;
  if (leitura.passados.length === 0)
    return (
      <section
        aria-labelledby="titulo-leitura-da-semana"
        className={cn(styles.cartao, 'grid gap-4')}
      >
        <h3 id="titulo-leitura-da-semana" className={styles.titulo}>
          Seu mapa védico na semana
        </h3>
        <SemDados
          acao={
            <Button asChild size="sm">
              <Link href="/profile">
                Completar o perfil
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        >
          {leitura.faltando}
        </SemDados>
      </section>
    );
  return (
    <>
      <section
        aria-labelledby="titulo-leitura-da-semana"
        className={styles.cartao}
      >
        <DiasDaSemana semana={semana} />
        {leitura.faltando ? (
          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            {leitura.faltando}
            <Link
              href="/profile"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Abrir o perfil
            </Link>
          </p>
        ) : null}
      </section>
      {leitura.fase || leitura.transitos.length > 0 ? (
        <div className={styles.fase}>
          {leitura.fase ? (
            <section
              aria-labelledby="titulo-fase-de-vida"
              className={styles.cartao}
            >
              <h3 id="titulo-fase-de-vida" className={styles.titulo}>
                Sua fase de vida
              </h3>
              <p>{leitura.fase}</p>
            </section>
          ) : null}
          {leitura.transitos.length > 0 ? (
            <section
              aria-labelledby="titulo-planetas-lentos"
              className={styles.cartao}
            >
              <h3 id="titulo-planetas-lentos" className={styles.titulo}>
                Os planetas lentos para você
              </h3>
              {leitura.transitos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
            </section>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function Percepcoes({ semana }: { semana: SemanaDaPessoa }) {
  return (
    <section aria-labelledby="titulo-percepcoes" className={styles.cartao}>
      <h3 id="titulo-percepcoes" className={styles.titulo}>
        O que a semana mostra
      </h3>
      {semana.percepcoes.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-4">
          {semana.percepcoes.map((percepcao) => (
            <li key={percepcao.texto} className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cosmic-light text-cosmic-strong"
              >
                ✦
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-foreground">
                  {percepcao.texto}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Base: {percepcao.base}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Ainda não há registros suficientes para comparar dias: cada comparação
          precisa de pelo menos {MINIMO_POR_GRUPO} dias de cada lado (por
          exemplo, dias favoráveis no seu mapa e dias sem, todos com prontidão).
          Registre o check-in e a reflexão da noite e a semana começa a falar.
        </p>
      )}
      <p className="mt-4 flex gap-1.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        São padrões de uma semana, não conclusões: servem para observar a sua
        rotina, não para diagnosticar.
      </p>
    </section>
  );
}

function Metas({ semana }: { semana: SemanaDaPessoa }) {
  return (
    <section aria-labelledby="titulo-metas-da-semana" className={styles.cartao}>
      <h3 id="titulo-metas-da-semana" className={styles.titulo}>
        <Target className="h-5 w-5 text-primary" aria-hidden="true" />
        Metas dia a dia
      </h3>
      {semana.metas.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-4">
          {semana.metas.map((meta) => {
            const fracao =
              meta.diasComRegistro === 0
                ? 0
                : meta.diasCumpridos / meta.diasComRegistro;
            return (
              <li key={meta.titulo}>
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium text-foreground">
                    {meta.titulo}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {meta.diasComRegistro === 0
                      ? 'sem registros'
                      : `${meta.diasCumpridos} de ${meta.diasComRegistro} ${meta.diasComRegistro === 1 ? 'dia' : 'dias'} com registro`}
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${meta.titulo}: cumprida em ${meta.diasCumpridos} de ${meta.diasComRegistro} dias com registro`}
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${fracao * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Nenhuma meta automática ativa. Metas de sono, passos, água, meditação
          ou minutos ativos aparecem aqui dia a dia.
        </p>
      )}
      <Button asChild variant="outline" className="mt-5">
        <Link href="/goals">
          Planejar a próxima semana
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}

function Reflexoes({
  semana,
  diaLiberado,
}: {
  semana: SemanaDaPessoa;
  /** A reflexão é feita em "Meu dia": o atalho só aparece se o plano o libera. */
  diaLiberado: boolean;
}) {
  const { mediasDaReflexao } = semana.resumo;
  const frases = semana.dias.filter((d) => d.reflexao?.frase);
  return (
    <section aria-labelledby="titulo-reflexoes" className={styles.cartao}>
      <h3 id="titulo-reflexoes" className={styles.titulo}>
        <MoonStar className="h-5 w-5 text-cosmic" aria-hidden="true" />
        Reflexões da noite
      </h3>
      {mediasDaReflexao ? (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            {(
              [
                ['Emocional', mediasDaReflexao.emocional],
                ['Corpo', mediasDaReflexao.corpo],
                ['Espiritual', mediasDaReflexao.espiritual],
              ] as const
            ).map(([rotulo, valor]) => (
              <div key={rotulo} className="rounded-2xl bg-muted p-3">
                <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                <dd className="text-xl font-semibold tabular-nums text-foreground">
                  {valor.toFixed(1).replace('.', ',')}
                  <span className="text-xs font-normal text-muted-foreground">
                    {' '}
                    /5
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            Média de {semana.resumo.reflexoes}{' '}
            {semana.resumo.reflexoes === 1 ? 'reflexão' : 'reflexões'}.
          </p>
          {frases.length > 0 ? (
            <ul className="mt-4 flex flex-col gap-2">
              {frases.map((dia) => (
                <li
                  key={dia.data}
                  className="rounded-xl border border-border px-3 py-2 text-sm"
                >
                  <span className="text-xs text-muted-foreground">
                    {rotuloDoDia(dia)}
                  </span>
                  <p className="text-foreground">{dia.reflexao?.frase}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <div className="mt-4">
          <SemDados
            acao={
              diaLiberado ? (
                <Button asChild size="sm" variant="outline">
                  <Link href="/dia#reflexao">
                    Fazer a reflexão de hoje
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : undefined
            }
          >
            Nenhuma reflexão nesta semana. Em um minuto, no fim do dia, você dá
            uma nota de 1 a 5 para as emoções, o corpo e o espiritual; as médias
            e as suas frases aparecem aqui.
          </SemDados>
        </div>
      )}
    </section>
  );
}

function TabelaDaSemana({ semana }: { semana: SemanaDaPessoa }) {
  const ceuPorData = new Map(semana.leitura.passados.map((d) => [d.data, d]));
  return (
    <section
      aria-labelledby="titulo-tabela-da-semana"
      className={cn(styles.cartao, styles.tabela)}
    >
      <details>
        <summary>
          <h3 id="titulo-tabela-da-semana" className={styles.titulo}>
            Ver a tabela da semana
          </h3>
        </summary>
        {semana.resumo.diasComRegistro === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Sem registros nesta semana: a tabela mostra o que o seu mapa disse
            de cada dia e se completa com o check-in e a reflexão da noite.
          </p>
        ) : null}
        {/* Rolável no celular: focável para quem navega pelo teclado. */}
        <div
          className="mt-4 overflow-x-auto rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          role="region"
          // Nome diferente da seção (tarefa 62): as duas regiões se chamavam
          // "Dia a dia".
          aria-label="Tabela do dia a dia (rolável)"
          tabIndex={0}
        >
          <table className="w-full min-w-[44rem] text-left text-sm">
            <caption className="sr-only">
              Registros e céu de cada dia da semana
            </caption>
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Dia
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Prontidão
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Sono
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Prática
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Reflexão (E · C · S)
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Para você (mapa)
                </th>
                <th scope="col" className="py-2 font-medium">
                  Lua em
                </th>
              </tr>
            </thead>
            <tbody>
              {semana.dias.map((dia) => {
                const pratica = praticaDoDia(dia);
                const ceu = ceuPorData.get(dia.data);
                return (
                  <tr key={dia.data} className="border-b border-border/60">
                    <th
                      scope="row"
                      className="py-2 pr-3 font-medium text-foreground"
                    >
                      {rotuloDoDia(dia)}
                    </th>
                    <td className="py-2 pr-3 tabular-nums">
                      {dia.prontidao ?? '—'}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {dia.sonoMinutos === null
                        ? '—'
                        : formatarSono(dia.sonoMinutos)}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {pratica > 0 ? `${pratica} min` : '—'}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {dia.reflexao
                        ? `${dia.reflexao.emocional} · ${dia.reflexao.corpo} · ${dia.reflexao.espiritual}`
                        : '—'}
                    </td>
                    <td className="py-2 pr-3">
                      {ceu?.paraVoce
                        ? `${ceu.paraVoce.qualidade === 'favoravel' && !ceu.paraVoce.pontoSensivel ? '★ ' : ''}${primeiraMaiuscula(ceu.paraVoce.pontoSensivel ? 'prudência' : ceu.paraVoce.tema)}`
                        : '—'}
                    </td>
                    <td className="py-2">{ceu?.luaEm ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function SuaSemana() {
  const { semana, carregando, erro } = useSemana();
  const rotaLiberada = useRotaLiberada();
  const metasLiberadas = rotaLiberada('/goals');
  const diaLiberado = rotaLiberada('/dia');
  const semProntidao =
    semana !== null && semana.dias.every((d) => d.prontidao === null);

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageIntro
        title="Semanal"
        description={
          semana
            ? `Toque em um dia para ver a leitura dele.${semana.lugar ? ` Horários de ${semana.lugar}.` : ''}`
            : 'Os seus dias pelo mapa, um a um.'
        }
      />

      {!semana && carregando ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-64" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      ) : !semana ? (
        <p
          role="alert"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <TriangleAlert className="h-4 w-4 text-warning" aria-hidden="true" />
          {erro ?? 'Não foi possível montar a sua semana.'}
        </p>
      ) : (
        <>
          <LeituraDaSemanaSecao semana={semana} />

          <section aria-labelledby="titulo-numeros-da-semana">
            <h3 id="titulo-numeros-da-semana" className="sr-only">
              Números da semana
            </h3>
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              <Indicador
                rotulo="Prontidão média"
                valor={
                  semana.resumo.prontidaoMedia === null
                    ? '—'
                    : String(semana.resumo.prontidaoMedia)
                }
                nota={variacao(
                  semana.resumo.prontidaoVariacao,
                  (v) => `${v} pts`
                )}
              />
              <Indicador
                rotulo="Sono médio"
                valor={
                  semana.resumo.sonoMedioMinutos === null
                    ? '—'
                    : formatarSono(semana.resumo.sonoMedioMinutos)
                }
                nota={variacao(
                  semana.resumo.sonoVariacaoMinutos,
                  (v) => `${v} min`
                )}
              />
              <Indicador
                rotulo="Dias com registro"
                valor={String(semana.resumo.diasComRegistro)}
                unidade="de 7"
              />
              <PlanFeatureGate features={['guided_breathing']} ocultar>
                {' '}
                <Indicador
                  rotulo="Respiração guiada"
                  valor={String(semana.resumo.respiracaoMinutos)}
                  unidade="min"
                />
              </PlanFeatureGate>
            </dl>
            {semana.resumo.diasComRegistro === 0 ? (
              <div className="mt-4">
                <SemDados acao={<BotaoRegistroDoDia />}>
                  Ainda não há registros nesta semana. O check-in leva menos de
                  um minuto (sono, energia, humor e estresse) e já calcula a sua
                  prontidão do dia.
                </SemDados>
              </div>
            ) : null}
          </section>

          <section
            aria-labelledby="titulo-grafico-da-semana"
            className={styles.cartao}
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h3 id="titulo-grafico-da-semana" className={styles.titulo}>
                <CalendarRange
                  className="h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                Prontidão por dia
              </h3>
              {semana.temMapa ? (
                <p className="text-xs text-muted-foreground">
                  <span className="text-golden" aria-hidden="true">
                    ★
                  </span>{' '}
                  Dia favorável no seu mapa
                </p>
              ) : null}
            </div>
            {semProntidao ? (
              <div className="mb-4">
                <SemDados acao={<BotaoRegistroDoDia variant="outline" />}>
                  A prontidão de cada dia aparece aqui a partir do check-in do
                  dia (ou dos sinais do seu dispositivo).
                  {semana.temMapa
                    ? ' As estrelas já mostram os dias favoráveis no seu mapa.'
                    : ''}
                </SemDados>
              </div>
            ) : null}
            <GraficoDaSemana dias={semana.dias} compacto={semProntidao} />
          </section>

          {/* Metas só com o acompanhamento de metas no plano. */}
          <div className={cn('grid gap-6', metasLiberadas && 'lg:grid-cols-2')}>
            <Percepcoes semana={semana} />
            {metasLiberadas ? <Metas semana={semana} /> : null}
          </div>
          <PlanFeatureGate features={['evening_reflection']} ocultar>
            <Reflexoes semana={semana} diaLiberado={diaLiberado} />
          </PlanFeatureGate>
          <TabelaDaSemana semana={semana} />
        </>
      )}
    </div>
  );
}
