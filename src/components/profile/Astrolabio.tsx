'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';

import Image from 'next/image';

import {
  AnelDosSignos,
  FundoDoCeu,
  lugar,
} from '@/components/dashboard/PecasDaRoda';
import roda from '@/components/dashboard/MapaOcidental.module.css';
import { arteDoSigno } from '@/components/dashboard/signos';
import { casaPorSignoInteiro } from '@/lib/astrology/astrolabio';
import {
  acomodarPlanetas,
  CENTRO,
  LADO_DA_RODA,
  ponto,
  RAIOS,
} from '@/lib/astrology/roda-ocidental';
import { linkDaPerguntaDoPonto } from '@/lib/astrology/ponto-do-mapa';
import type { MapaNatalJson } from '@/lib/astrology/serializacao';
import type { Graha } from '@/lib/astrology/sideral';
import type { LeituraDeGraha } from '@/lib/lyra/leitura-do-mapa';
import { SIGNOS } from '@/lib/astrology/sideral';
import { cn } from '@/lib/utils';

import { ArteDoPlaneta } from './ArteDoPlaneta';
import estilo from './Astrolabio.module.css';

type Planeta = MapaNatalJson['planetas'][number];

function descricao(p: Planeta) {
  return `${p.nome} em ${p.signo} ${p.grau}${p.retrogrado ? ', retrógrado' : ''}${
    p.casa ? `, casa ${p.casa}` : ''
  }`;
}

/**
 * Astrolábio Vivo (tarefa 186): o mapa sideral do próprio titular como uma
 * roda desenhada das longitudes reais do Motor. Clicar num planeta (ou
 * escolhê-lo na lista, pelo teclado ou leitor de tela) abre o cálculo dele:
 * signo, grau, nakshatra, casa e o método, com as limitações da hora de
 * nascimento. Nada aqui é estimado pela interface.
 */
export function Astrolabio({
  mapa,
  leituras = [],
  pontoInicial = null,
  sincronizarUrl = false,
}: {
  mapa: MapaNatalJson;
  /** Leitura determinística do Motor para cada planeta (tarefa 187). */
  leituras?: LeituraDeGraha[];
  /** Planeta já escolhido ao abrir (volta do chat, `/?ponto=sol`). */
  pontoInicial?: string | null;
  /** Guarda o planeta escolhido em `?ponto=` (tarefa 181), no Painel. */
  sincronizarUrl?: boolean;
}) {
  const id = useId();
  const [selecionado, setSelecionado] = useState<string | null>(
    mapa.planetas.some((p) => p.graha === pontoInicial) ? pontoInicial : null
  );
  const leitura = leituras.find((l) => l.graha === selecionado) ?? null;
  const botoes = useRef(new Map<string, HTMLButtonElement>());

  // Volta do chat (tarefas 181 e 187): o foco vai para o planeta de origem.
  useEffect(() => {
    if (pontoInicial) botoes.current.get(pontoInicial)?.focus();
  }, [pontoInicial]);

  /**
   * Troca de planeta com transição contínua quando o navegador oferece View
   * Transitions e a pessoa não pediu menos movimento; sem isso, troca direto.
   * A URL guarda só o identificador do planeta, sem entrada nova no
   * histórico: recarregar mantém o ponto e o Voltar continua normal.
   */
  function escolher(graha: string) {
    const aplicar = () => setSelecionado(graha);
    if (sincronizarUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('ponto', graha);
      window.history.replaceState(
        window.history.state,
        '',
        url.pathname + url.search + url.hash
      );
    }
    const reduzir = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (typeof document.startViewTransition === 'function' && !reduzir) {
      document.startViewTransition(() => flushSync(aplicar));
      return;
    }
    aplicar();
  }
  const ascendente = mapa.lagna?.longitude ?? 0;
  const indiceDoLagna = mapa.lagna?.indiceDoSigno ?? null;
  // Casas por signo inteiro: a borda de cada signo é a borda da casa, então
  // as ilustrações não passam de um signo para o outro.
  const acomodados = acomodarPlanetas(
    mapa.planetas,
    indiceDoLagna === null ? null : indiceDoLagna * 30
  ).map((p) => ({
    ...p,
    raio: p.faixa === 'fora' ? RAIOS.planetaDeFora : RAIOS.planetaDeDentro,
  }));
  const planeta = mapa.planetas.find((p) => p.graha === selecionado) ?? null;
  const semHora = mapa.precisaoDaHora === 'desconhecida';
  const nomeCurto = (p: Planeta) => p.nome.split(' (')[0];

  return (
    <section aria-labelledby={`${id}-titulo`} className="grid min-w-0 gap-3">
      <div>
        <h3 id={`${id}-titulo`} className={estilo.titulo}>
          <span aria-hidden="true">🪐</span> Astrolábio do seu céu
        </h3>
        <p className="text-xs text-muted-foreground">
          {mapa.lagna
            ? 'O ascendente (Lagna) fica à esquerda; o zodíaco segue no sentido anti-horário.'
            : 'Sem a hora de nascimento não há ascendente nem casas: a roda começa em Áries, à esquerda.'}{' '}
          Toque num planeta na roda ou na lista para ver o cálculo.
        </p>
      </div>
      {/* Tarefa 248: a mesma linguagem da roda ocidental (tarefa 242) — céu
          com profundidade, signos ilustrados e coloridos por elemento,
          planetas ilustrados — com casas por signo inteiro e entrada
          animada (parada com prefers-reduced-motion). */}
      <div className={roda.mapa}>
        <div
          className={cn(roda.roda, estilo.entrada)}
          data-hora-estimada={mapa.precisaoDaHora === 'estimada'}
        >
          <svg
            viewBox={`0 0 ${LADO_DA_RODA} ${LADO_DA_RODA}`}
            aria-hidden="true"
            focusable="false"
          >
            <FundoDoCeu />
            <AnelDosSignos
              ascendente={ascendente}
              destacados={planeta ? [planeta.signo] : []}
            />
            {SIGNOS.map((nome, i) => {
              const a = ponto(i * 30, RAIOS.zodiaco, ascendente);
              const b = ponto(i * 30, RAIOS.aspecto, ascendente);
              return (
                <line
                  key={nome}
                  x1={a.x.toFixed(2)}
                  y1={a.y.toFixed(2)}
                  x2={b.x.toFixed(2)}
                  y2={b.y.toFixed(2)}
                  className={roda.cuspide}
                />
              );
            })}
            <circle
              cx={CENTRO}
              cy={CENTRO}
              r={RAIOS.aspecto}
              className={roda.anel}
            />
            {mapa.lagna ? (
              <line
                x1={ponto(ascendente, RAIOS.zodiaco, ascendente).x.toFixed(2)}
                y1={CENTRO}
                x2={CENTRO}
                y2={CENTRO}
                className={cn(roda.cuspide, roda.eixo)}
              />
            ) : null}
            {acomodados.map((p) => {
              const exato = ponto(p.longitude, RAIOS.zodiaco - 4, ascendente);
              const perto = ponto(p.posicaoNoDesenho, p.raio + 40, ascendente);
              return (
                <g key={p.graha} className={roda.marca}>
                  <line
                    x1={exato.x.toFixed(2)}
                    y1={exato.y.toFixed(2)}
                    x2={perto.x.toFixed(2)}
                    y2={perto.y.toFixed(2)}
                  />
                  <circle
                    cx={exato.x.toFixed(2)}
                    cy={exato.y.toFixed(2)}
                    r="6"
                  />
                </g>
              );
            })}
          </svg>
          {SIGNOS.map((nome, i) => {
            const arte = arteDoSigno(nome);
            return (
              <span
                key={nome}
                className={cn(roda.ponto, roda.signo)}
                style={lugar(i * 30 + 15, RAIOS.signo, ascendente)}
                aria-hidden="true"
                title={nome}
              >
                {arte ? <Image src={arte} alt="" sizes="64px" /> : null}
              </span>
            );
          })}
          {indiceDoLagna !== null
            ? SIGNOS.map((nome, i) => (
                <span
                  key={nome}
                  className={cn(
                    roda.ponto,
                    roda.numero,
                    casaPorSignoInteiro(i, indiceDoLagna) === 1 && estilo.casaUm
                  )}
                  style={lugar(i * 30 + 15, RAIOS.casa, ascendente)}
                  aria-hidden="true"
                >
                  {casaPorSignoInteiro(i, indiceDoLagna)}
                </span>
              ))
            : null}
          {acomodados.map((p, ordem) => (
            // Atalho de toque sobre o desenho; o teclado e o leitor de tela
            // usam a lista ao lado, com os mesmos planetas.
            <button
              key={p.graha}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={cn(roda.ponto, roda.planeta, estilo.astro)}
              style={{
                ...lugar(p.posicaoNoDesenho, p.raio, ascendente),
                animationDelay: `${200 + ordem * 60}ms`,
              }}
              aria-pressed={p.graha === selecionado}
              title={descricao(p)}
              onClick={() => escolher(p.graha)}
            >
              <ArteDoPlaneta graha={p.graha} className={roda.globo} />
              {p.retrogrado ? (
                <span className={roda.retrogrado} aria-hidden="true">
                  ℞
                </span>
              ) : null}
            </button>
          ))}
          {mapa.lagna ? (
            <span className={roda.ascendente} aria-hidden="true">
              ASC
            </span>
          ) : null}
        </div>

        <div
          aria-live="polite"
          className={roda.cartao}
          style={{ viewTransitionName: 'ponto-do-mapa' }}
        >
          {planeta ? (
            <>
              <div className={estilo.cabecalho}>
                <ArteDoPlaneta graha={planeta.graha} className={estilo.arte} />
                <div className="min-w-0">
                  <h4 className={estilo.nome}>{nomeCurto(planeta)}</h4>
                  <ul className={estilo.selos} aria-label="Resumo do ponto">
                    <li>
                      {arteDoSigno(planeta.signo) ? (
                        <Image
                          src={arteDoSigno(planeta.signo)!}
                          alt=""
                          sizes="20px"
                          className={estilo.seloArte}
                        />
                      ) : null}
                      {planeta.signo} {planeta.grau}
                    </li>
                    <li>
                      <span aria-hidden="true">🏠</span>{' '}
                      {planeta.casa ? `Casa ${planeta.casa}` : 'Sem casa'}
                    </li>
                    {planeta.retrogrado ? (
                      <li>
                        <span aria-hidden="true">℞</span> Retrógrado
                      </li>
                    ) : null}
                  </ul>
                </div>
              </div>
              <dl className={estilo.dados}>
                <div>
                  <dt>
                    <span aria-hidden="true">✨</span> Nakshatra
                  </dt>
                  <dd>
                    {planeta.nakshatra}, pada {planeta.pada}
                  </dd>
                </div>
                <div>
                  <dt>
                    <span aria-hidden="true">🏠</span> Casa
                  </dt>
                  <dd>
                    {planeta.casa
                      ? `Casa ${planeta.casa}${mapa.precisaoDaHora === 'estimada' ? ' (hora estimada: pode mudar)' : ''}`
                      : 'Não calculada: falta a hora de nascimento'}
                  </dd>
                </div>
                {leitura ? (
                  <div>
                    <dt>
                      <span aria-hidden="true">🔮</span> Leitura da Lyra
                    </dt>
                    <dd className="leading-relaxed">{leitura.texto}</dd>
                  </div>
                ) : null}
                {planeta.graha === 'lua' && semHora && mapa.possibilidades ? (
                  <div>
                    <dt>
                      <span aria-hidden="true">⏳</span> Limitação
                    </dt>
                    <dd>
                      Sem a hora, a Lua aparece na posição do meio-dia. No seu
                      dia de nascimento ela passou por{' '}
                      {mapa.possibilidades.signosDaLua.join(' e ')}.
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt>
                    <span aria-hidden="true">📐</span> Método
                  </dt>
                  <dd>
                    Zodíaco sideral com ayanamsha Lahiri; longitude sideral{' '}
                    {planeta.longitude.toLocaleString('pt-BR', {
                      maximumFractionDigits: 2,
                    })}
                    °; casas por signo inteiro a partir do Lagna.
                    {planeta.graha === 'rahu' || planeta.graha === 'ketu'
                      ? ' Nodo lunar verdadeiro, não o médio.'
                      : ''}
                  </dd>
                </div>
              </dl>
              <Link
                href={linkDaPerguntaDoPonto({
                  graha: planeta.graha as Graha,
                  signo: planeta.signo,
                  casa: planeta.casa,
                })}
                className={estilo.perguntar}
              >
                <span aria-hidden="true">💬</span> Perguntar à Lyra sobre este
                ponto
              </Link>
              <p className="mt-1 text-xs text-muted-foreground">
                Abre o chat com a pergunta escrita para você revisar. Vai só o
                planeta e a posição, nunca a sua data de nascimento.
              </p>
            </>
          ) : (
            <p className={estilo.vazio}>
              <span aria-hidden="true">🔭</span> Escolha um planeta na roda ou
              na lista para ver o cálculo dele.
            </p>
          )}
        </div>
      </div>

      <ul aria-label="Planetas do mapa" className={roda.planetas}>
        {mapa.planetas.map((p) => (
          <li key={p.graha}>
            <button
              type="button"
              ref={(el) => {
                if (el) botoes.current.set(p.graha, el);
                else botoes.current.delete(p.graha);
              }}
              className={roda.linha}
              aria-pressed={p.graha === selecionado}
              aria-label={descricao(p)}
              onClick={() => escolher(p.graha)}
            >
              <ArteDoPlaneta graha={p.graha} className={roda.arteDaLista} />
              <span>
                <strong>{nomeCurto(p)}</strong> em {p.signo}
                <small>
                  {p.grau}
                  {p.casa ? ` · casa ${p.casa}` : ''}
                  {p.retrogrado ? ' · retrógrado' : ''}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
