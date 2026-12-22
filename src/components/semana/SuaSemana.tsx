'use client';

import Image from 'next/image';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Info,
  MoonStar,
  Target,
  TriangleAlert,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRotaLiberada } from '@/hooks/use-rota-liberada';
import { useSemana } from '@/hooks/use-semana';
import type { SemanaDaPessoa } from '@/lib/semana/servico';
import { cn } from '@/lib/utils';

import { DiasDaSemana } from './DiasDaSemana';
import { rotuloDoDia } from './GraficoDaSemana';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import lua from '@/assets/celestial/lua-transparente.png';
import styles from './Semana.module.css';

/**
 * Página "Semanal", antes "Sua semana" (tarefas 44 e 271): o céu de cada dia
 * pelo mapa da pessoa (a semana que passou e a que vem), com metas e
 * reflexões. Desde a tarefa 328 abre com a fase de vida e os planetas lentos
 * em cartões menores, depois a leitura do dia escolhido e os dias; saíram os
 * números de prontidão e sono, o gráfico, as percepções e a tabela.
 */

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

/** "21 de dezembro" a partir de "2026-12-21", sem fuso do navegador. */
function dataLonga(dia: string) {
  const [ano, mes, numero] = dia.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(ano, mes - 1, numero)));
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
      {leitura.fase || leitura.transitos.length > 0 ? (
        <div className={styles.fase}>
          {leitura.fase ? (
            <section
              aria-labelledby="titulo-fase-de-vida"
              className={styles.faseCartao}
            >
              <Image
                src={lua}
                alt=""
                className={styles.faseArte}
                sizes="120px"
              />
              <h3 id="titulo-fase-de-vida" className={styles.faseTitulo}>
                <span className={styles.faseIcone} aria-hidden="true">
                  🌗
                </span>
                Sua fase de vida
              </h3>
              <p>{leitura.fase}</p>
            </section>
          ) : null}
          {leitura.transitos.length > 0 ? (
            <section
              aria-labelledby="titulo-planetas-lentos"
              className={styles.faseCartao}
            >
              <Image
                src={ceu}
                alt=""
                className={styles.faseArte}
                sizes="120px"
              />
              <h3 id="titulo-planetas-lentos" className={styles.faseTitulo}>
                <span className={styles.faseIcone} aria-hidden="true">
                  🪐
                </span>
                Os planetas lentos para você
              </h3>
              {leitura.transitos.map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
            </section>
          ) : null}
        </div>
      ) : null}
      <DiasDaSemana semana={semana}>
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
      </DiasDaSemana>
    </>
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

export function SuaSemana() {
  const { semana, carregando, erro } = useSemana();
  const rotaLiberada = useRotaLiberada();
  const metasLiberadas = rotaLiberada('/goals');
  const diaLiberado = rotaLiberada('/dia');

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Abertura premium (tarefa 356), no desenho do Início: olho com fio
          dourado, título editorial e pílulas com o lugar e o dia. */}
      <section className={styles.abertura} aria-labelledby="titulo-da-semana">
        <p className={styles.olho}>SUA SEMANA COM A LYRA</p>
        <div className={styles.aberturaLinha}>
          <div className="min-w-0">
            <h2 id="titulo-da-semana" className={styles.aberturaTitulo}>
              Semanal
            </h2>
            <p className={styles.aberturaTexto}>
              {semana
                ? 'Os seus dias pelo mapa, um a um. Toque em um dia para ver a leitura dele.'
                : 'Os seus dias pelo mapa, um a um.'}
            </p>
          </div>
          {semana ? (
            <ul className={styles.pilulas} aria-label="Sobre esta semana">
              <li>
                <span aria-hidden="true">🗓️</span>
                Hoje, {dataLonga(semana.fim)}
              </li>
              {semana.lugar ? (
                <li>
                  <span aria-hidden="true">📍</span>
                  {semana.lugar}
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </section>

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

          <PlanFeatureGate features={['guided_breathing']} ocultar>
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              <Indicador
                rotulo="Respiração guiada na semana"
                valor={String(semana.resumo.respiracaoMinutos)}
                unidade="min"
              />
            </dl>
          </PlanFeatureGate>
          {/* Metas só com o acompanhamento de metas no plano. */}
          {metasLiberadas ? <Metas semana={semana} /> : null}
          <PlanFeatureGate features={['evening_reflection']} ocultar>
            <Reflexoes semana={semana} diaLiberado={diaLiberado} />
          </PlanFeatureGate>
        </>
      )}
    </div>
  );
}
