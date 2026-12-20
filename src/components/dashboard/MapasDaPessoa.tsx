'use client';

import * as React from 'react';
import Image from 'next/image';

import { ArteDoPlaneta } from '@/components/profile/ArteDoPlaneta';
import {
  CASAS_DO_NORTE,
  linhasDaCasa,
  ocupantesPorSigno,
  signoDaCasa,
} from '@/lib/astrology/carta-vedica';
import {
  acomodarPlanetas,
  CENTRO,
  fatia,
  LADO_DA_RODA,
  ponto,
  RAIOS,
} from '@/lib/astrology/roda-ocidental';
import type { MapaNatalJson } from '@/lib/astrology/serializacao';
import type { MapaOcidentalDoTitular } from '@/lib/astrology/tropical-do-perfil';
import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import {
  moduladoresDoMomento,
  SA_MINIMO,
  tetoDoMomento,
} from '@/lib/lyra/score-de-acao';
import { cn } from '@/lib/utils';

import roda from './MapaOcidental.module.css';
import styles from './MapasDaPessoa.module.css';
import {
  AnelDosSignos,
  CLASSE_DO_ASPECTO,
  ELEMENTO,
  FundoDoCeu,
  lugar,
  SIGNOS,
} from './PecasDaRoda';
import { arteDoSigno } from './signos';

/**
 * Os quatro mapas da pessoa, em tamanho de cartão (tarefa 306). Tudo é
 * desenhado com as posições que o motor calculou; o que depende de um dado
 * que falta aparece escrito na legenda, nunca inventado. Para explorar tocando
 * em cada parte existe o mapa completo, em "Explorar meu mapa".
 */

type Mapa = MapaNatalJson;

const CAIXA = `0 0 ${LADO_DA_RODA} ${LADO_DA_RODA}`;
const listar = (itens: readonly string[]) =>
  new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(itens);
const nomeCurto = (nome: string) => nome.split(' (')[0];

function Figura({
  rotulo,
  legenda,
  className,
  children,
}: {
  rotulo: string;
  className?: string;
  legenda: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <figure className={cn(styles.figura, roda.paleta, className)}>
      <div className={styles.desenho} role="img" aria-label={rotulo}>
        {children}
      </div>
      <figcaption>{legenda}</figcaption>
    </figure>
  );
}

/** O que a hora de nascimento deixa incerto, em poucas palavras. */
function avisoDaHora(mapa: Mapa) {
  if (mapa.precisaoDaHora === 'estimada') {
    return 'Hora estimada: ascendente e casas são aproximados.';
  }
  if (mapa.lagna) return null;
  return mapa.precisaoDaHora === 'desconhecida'
    ? 'Sem a hora de nascimento não há ascendente nem casas, e a Lua é aproximada.'
    : 'Nessa latitude o ascendente e as casas não são calculados.';
}

const onde = (mapa: Mapa) =>
  mapa.planetas.map((p) => `${nomeCurto(p.nome)} em ${p.signo}`).join(', ');

/* ---------------------------------------------------------------- Védico */

const SIGLA_DO_SIGNO = 'Ári Tou Gêm Cân Leã Vir Lib Esc Sag Cap Aqu Pei'.split(
  ' '
);
/** Coluna e linha de cada signo na carta do sul, que tem os signos fixos. */
const CELA_DO_SUL = [
  [1, 0],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
  [0, 3],
  [0, 2],
  [0, 1],
  [0, 0],
] as const;

function Siglas({
  linhas,
  x,
  y,
}: {
  linhas: readonly string[];
  x: number;
  y: number;
}) {
  const altura = 21;
  return linhas.map((linha, i) => (
    <text
      key={linha}
      x={x}
      y={y + (i - (linhas.length - 1) / 2) * altura}
      fontSize="18"
      className={linha.startsWith('Asc') ? styles.ascendente : styles.sigla}
    >
      {linha}
    </text>
  ));
}

export function MapaVedicoDaPessoa({ mapa }: { mapa: Mapa }) {
  const porSigno = ocupantesPorSigno({
    lagna: mapa.lagna
      ? { ponto: 'lagna', indiceDoSigno: mapa.lagna.indiceDoSigno }
      : null,
    planetas: mapa.planetas.map((p) => ({
      ponto: p.graha,
      indiceDoSigno: p.indiceDoSigno,
    })),
  });
  const lagna = mapa.lagna;
  return (
    <Figura
      rotulo={`Seu mapa védico: ${lagna ? `ascendente em ${lagna.signo}, ` : ''}${onde(mapa)}`}
      legenda={
        <>
          {lagna
            ? `Ascendente em ${lagna.signo} e Lua em ${mapa.lua.signo}. `
            : null}
          {avisoDaHora(mapa)}
        </>
      }
    >
      <svg
        viewBox="-3 -3 406 406"
        aria-hidden="true"
        focusable="false"
        className={styles.carta}
      >
        <rect width="400" height="400" className={styles.papel} />
        {lagna
          ? CASAS_DO_NORTE.map(({ casa, pontos, centro, numero, linhas }) => {
              const signo = signoDaCasa(casa, lagna.indiceDoSigno);
              return (
                <g key={casa}>
                  <polygon
                    points={pontos}
                    className={styles.casa}
                    data-primeira={casa === 1}
                  />
                  <text
                    x={numero[0]}
                    y={numero[1]}
                    fontSize="14"
                    className={styles.numero}
                  >
                    {signo + 1}
                  </text>
                  <Siglas
                    linhas={linhasDaCasa(porSigno.get(signo) ?? [], linhas)}
                    x={centro[0]}
                    y={centro[1]}
                  />
                </g>
              );
            })
          : CELA_DO_SUL.map(([coluna, linha], signo) => (
              <g key={signo}>
                <rect
                  x={coluna * 100}
                  y={linha * 100}
                  width="100"
                  height="100"
                  className={styles.casa}
                />
                <text
                  x={coluna * 100 + 24}
                  y={linha * 100 + 16}
                  fontSize="14"
                  className={styles.numero}
                >
                  {SIGLA_DO_SIGNO[signo]}
                </text>
                <Siglas
                  linhas={linhasDaCasa(porSigno.get(signo) ?? [], 3)}
                  x={coluna * 100 + 50}
                  y={linha * 100 + 60}
                />
              </g>
            ))}
      </svg>
    </Figura>
  );
}

/* ------------------------------------------------- Samādhi e Quântico */

function Signos({ ascendente }: { ascendente: number }) {
  return SIGNOS.map((signo, i) => {
    const arte = arteDoSigno(signo);
    return (
      <span
        key={signo}
        className={cn(roda.ponto, roda.signo)}
        style={lugar(i * 30 + 15, RAIOS.signo, ascendente)}
      >
        {arte ? <Image src={arte} alt="" sizes="40px" /> : null}
      </span>
    );
  });
}

/** Os planetas da pessoa nas faixas pedidas, sem um cobrir o outro. */
function Planetas({
  planetas,
  ascendente,
  raios,
  className,
}: {
  planetas: ReadonlyArray<{ id: string; longitude: number }>;
  ascendente: number;
  raios: { fora: number; dentro: number };
  className?: string;
}) {
  return acomodarPlanetas(planetas).map((p) => (
    <span
      key={p.id}
      className={cn(roda.ponto, roda.planeta, className)}
      style={lugar(p.posicaoNoDesenho, raios[p.faixa], ascendente)}
    >
      <ArteDoPlaneta graha={p.id} className={roda.globo} />
    </span>
  ));
}

const doMapa = (mapa: Mapa) =>
  mapa.planetas.map((p) => ({ id: p.graha, longitude: p.longitude }));

type Elemento = keyof LeituraDaLyra['samadhi']['elementos']['contagem'];
type Centro = LeituraDaLyra['samadhi']['centros']['ativos'][number];

/** Roda de Cura: cada direção ocupa um quarto da roda (0° = direita). */
const DIRECOES: ReadonlyArray<{
  elemento: Elemento;
  direcao: string;
  angulo: number;
}> = [
  { elemento: 'ar', direcao: 'Leste', angulo: 0 },
  { elemento: 'terra', direcao: 'Norte', angulo: 90 },
  { elemento: 'agua', direcao: 'Oeste', angulo: 180 },
  { elemento: 'fogo', direcao: 'Sul', angulo: 270 },
];
const VISUAL = {
  fogo: ELEMENTO.fogo,
  terra: ELEMENTO.terra,
  ar: ELEMENTO.ar,
  agua: ELEMENTO['água'],
} satisfies Record<Elemento, unknown>;

/** Centros de energia, de cima para baixo, e os planetas de cada um. */
const CENTROS: ReadonlyArray<{ nome: string; grahas: readonly Centro[] }> = [
  { nome: 'terceiro olho', grahas: ['sol', 'lua'] },
  { nome: 'garganta', grahas: ['mercurio'] },
  { nome: 'coração', grahas: ['venus'] },
  { nome: 'plexo solar', grahas: ['marte'] },
  { nome: 'sacral', grahas: ['jupiter'] },
  { nome: 'raiz', grahas: ['saturno'] },
];

export function MapaSamadhiDaPessoa({
  mapa,
  samadhi,
}: {
  mapa: Mapa;
  samadhi: LeituraDaLyra['samadhi'];
}) {
  const ascendente = mapa.lagna?.longitude ?? 0;
  const { contagem, dominantes } = samadhi.elementos;
  const total = Object.values(contagem).reduce((soma, n) => soma + n, 0);
  const tem = (lista: readonly Centro[], grahas: readonly Centro[]) =>
    grahas.some((graha) => lista.includes(graha));
  const ativos = CENTROS.filter((c) => tem(samadhi.centros.ativos, c.grahas));
  const raizes = DIRECOES.filter((d) => dominantes.includes(d.elemento)).map(
    (d) => `${VISUAL[d.elemento].nome} (${d.direcao})`
  );
  return (
    <Figura
      rotulo={`Seu mapa Lyra DM Samādhi: raízes de ${listar(raizes)}; ${
        ativos.length > 0
          ? `centros de energia mais ativos: ${listar(ativos.map((c) => c.nome))}`
          : 'nenhum centro de energia dominante'
      }; ${onde(mapa)}`}
      legenda={
        <>
          Raízes de {listar(raizes)}.{' '}
          {ativos.length > 0
            ? `No centro, acesos: ${listar(ativos.map((c) => c.nome))}. `
            : 'No centro, nenhum ponto domina. '}
          {avisoDaHora(mapa)}
        </>
      }
    >
      <svg viewBox={CAIXA} aria-hidden="true" focusable="false">
        <FundoDoCeu />
        <AnelDosSignos ascendente={ascendente} destacados={[]} />
        {DIRECOES.map(({ elemento, angulo }) => {
          const meio = ponto(angulo + 180, 154);
          return (
            <g key={elemento} className={VISUAL[elemento].classe}>
              <path
                d={fatia(angulo + 180 - 45, 90, 196, 112)}
                className={styles.direcao}
                data-dominante={dominantes.includes(elemento)}
                style={{
                  fillOpacity: 0.12 + (contagem[elemento] / total) * 1.2,
                }}
              />
              <text
                x={meio.x.toFixed(1)}
                y={meio.y.toFixed(1)}
                fontSize="46"
                className={styles.contagem}
              >
                {contagem[elemento]}
              </text>
            </g>
          );
        })}
        {CENTROS.map(({ nome, grahas }, i) => (
          <circle
            key={nome}
            cx={CENTRO}
            cy={CENTRO - 82 + i * 33}
            r="13"
            className={styles.centro}
            data-ativo={tem(samadhi.centros.ativos, grahas)}
            data-cuidado={tem(samadhi.centros.cuidado, grahas)}
          />
        ))}
      </svg>
      <Signos ascendente={ascendente} />
      <Planetas
        planetas={doMapa(mapa)}
        ascendente={ascendente}
        raios={{ fora: RAIOS.planetaDeFora, dentro: RAIOS.planetaDeDentro }}
      />
    </Figura>
  );
}

const PERGUNTAS = [
  {
    id: 'energia',
    modulador: 'corpo',
    nome: 'Energia',
    maximo: 10,
    unidade: '/10',
    raio: 300,
    classe: roda.terra,
  },
  {
    id: 'pressao',
    modulador: 'pressao',
    nome: 'Pressão',
    maximo: 10,
    unidade: '/10',
    raio: 250,
    classe: roda.agua,
  },
  {
    id: 'minutos',
    modulador: 'tempo',
    nome: 'Tempo livre',
    maximo: 60,
    unidade: ' min',
    raio: 200,
    classe: roda.fogo,
  },
] as const;

/**
 * O Quântico é lido no momento: os planetas são os do nascimento; energia,
 * pressão e tempo são ditos agora. As respostas ficam só nesta tela: não são
 * gravadas nem enviadas.
 */
export function MapaQuanticoDaPessoa({ mapa }: { mapa: Mapa }) {
  const id = React.useId();
  const [resposta, setResposta] = React.useState<
    Partial<Record<(typeof PERGUNTAS)[number]['id'], number>>
  >({});
  const { energia, pressao, minutos } = resposta;
  const momento =
    energia !== undefined && pressao !== undefined && minutos !== undefined
      ? { energia, pressao, minutos }
      : null;
  const teto = momento ? tetoDoMomento(momento) : null;
  const partes = moduladoresDoMomento({
    energia: energia ?? 0,
    pressao: pressao ?? 10,
    minutos: minutos ?? 0,
  });
  const ascendente = mapa.lagna?.longitude ?? 0;
  return (
    <Figura
      className={styles.comControles}
      rotulo={`Seu mapa Quântico: ${teto === null ? 'responda como você está agora para calcular' : `Score de Ação de até ${teto} de 100`}; ${onde(mapa)}`}
      legenda={
        <>
          <span className={styles.controles}>
            {PERGUNTAS.map((p) => {
              const valor = resposta[p.id];
              const gravar = (
                evento: React.SyntheticEvent<HTMLInputElement>
              ) => {
                const novo = Number(evento.currentTarget.value);
                setResposta((atual) => ({ ...atual, [p.id]: novo }));
              };
              return (
                <span key={p.id} className={cn(styles.controle, p.classe)}>
                  <label htmlFor={`${id}-${p.id}`}>{p.nome}</label>
                  <input
                    id={`${id}-${p.id}`}
                    type="range"
                    min="0"
                    max={p.maximo}
                    step={p.id === 'minutos' ? 5 : 1}
                    value={valor ?? 0}
                    aria-valuetext={
                      valor === undefined
                        ? 'sem resposta'
                        : `${valor}${p.id === 'minutos' ? ' minutos' : ' de 10'}`
                    }
                    onChange={gravar}
                    // Zero também é resposta: tocar sem arrastar já vale.
                    onClick={gravar}
                  />
                  <output htmlFor={`${id}-${p.id}`}>
                    {valor === undefined ? '—' : `${valor}${p.unidade}`}
                  </output>
                </span>
              );
            })}
          </span>
          <span aria-live="polite">
            {teto === null
              ? 'Como você está agora? Responda as três para desenhar o seu momento.'
              : teto >= SA_MINIMO
                ? `Até ${teto} de 100: cabe uma ação que combine com você.`
                : `Até ${teto} de 100: escolha algo menor ou descanse antes.`}
          </span>{' '}
          Desenho Humano e Arkático ainda não são calculados.
        </>
      }
    >
      <svg viewBox={CAIXA} aria-hidden="true" focusable="false">
        <FundoDoCeu />
        {[452, 384].map((raio) => (
          <circle
            key={raio}
            cx={CENTRO}
            cy={CENTRO}
            r={raio}
            className={styles.orbita}
          />
        ))}
        {PERGUNTAS.map((p) => (
          <g key={p.id} className={p.classe}>
            <circle
              cx={CENTRO}
              cy={CENTRO}
              r={p.raio}
              className={styles.trilho}
            />
            {resposta[p.id] !== undefined && partes[p.modulador] > 0 ? (
              <circle
                cx={CENTRO}
                cy={CENTRO}
                r={p.raio}
                pathLength="100"
                strokeDasharray={`${(partes[p.modulador] * 100).toFixed(1)} 100`}
                transform={`rotate(-90 ${CENTRO} ${CENTRO})`}
                className={styles.arco}
              />
            ) : null}
          </g>
        ))}
        <text
          x={CENTRO}
          y={teto === null ? CENTRO : CENTRO - 18}
          fontSize={teto === null ? 60 : 130}
          className={styles.contagem}
        >
          {teto ?? 'agora?'}
        </text>
        {teto === null ? null : (
          <text
            x={CENTRO}
            y={CENTRO + 72}
            fontSize="42"
            className={styles.numero}
          >
            de 100
          </text>
        )}
      </svg>
      <Planetas
        planetas={doMapa(mapa)}
        ascendente={ascendente}
        raios={{ fora: 452, dentro: 384 }}
        className={styles.pequeno}
      />
    </Figura>
  );
}

/* ------------------------------------------------------------- Ocidental */

export function MapaOcidentalDaPessoa({
  mapa,
  horaEstimada,
}: {
  mapa: NonNullable<MapaOcidentalDoTitular['mapa']>;
  horaEstimada: boolean;
}) {
  if ('sol' in mapa) {
    const signos = mapa.sol.signosPossiveis;
    const nome = signos.join(' ou ');
    return (
      <Figura
        rotulo={`Roda dos signos com o seu Sol em ${nome}`}
        legenda={`Sol em ${nome}. Com a hora e a cidade de nascimento aparecem os outros planetas e as casas.`}
      >
        <svg viewBox={CAIXA} aria-hidden="true" focusable="false">
          <FundoDoCeu />
          <AnelDosSignos ascendente={0} destacados={signos} />
        </svg>
        <Signos ascendente={0} />
        <ArteDoPlaneta graha="sol" className={roda.solNoCentro} />
      </Figura>
    );
  }
  const ascendente = mapa.ascendente?.longitude ?? 0;
  const longitudeDe = new Map(
    mapa.planetas.map((p) => [p.planeta, p.posicao.longitude])
  );
  const doSol = mapa.planetas.find((p) => p.planeta === 'sol');
  return (
    <Figura
      rotulo={`Seu mapa ocidental: ${mapa.ascendente ? `ascendente em ${mapa.ascendente.signo}, ` : ''}${mapa.planetas.map((p) => `${p.planeta} em ${p.posicao.signo}`).join(', ')}`}
      legenda={
        <>
          Sol em {doSol?.posicao.signo}
          {mapa.ascendente ? ` e ascendente em ${mapa.ascendente.signo}` : ''}.
          {horaEstimada
            ? ' Hora estimada: ascendente e casas são aproximados.'
            : ''}
        </>
      }
    >
      <svg viewBox={CAIXA} aria-hidden="true" focusable="false">
        <FundoDoCeu />
        <AnelDosSignos ascendente={ascendente} destacados={[]} />
        {mapa.casas?.map(({ numero, cuspide }) => {
          const a = ponto(cuspide.longitude, RAIOS.zodiaco, ascendente);
          const b = ponto(cuspide.longitude, RAIOS.aspecto, ascendente);
          return (
            <line
              key={numero}
              x1={a.x.toFixed(2)}
              y1={a.y.toFixed(2)}
              x2={b.x.toFixed(2)}
              y2={b.y.toFixed(2)}
              className={cn(roda.cuspide, numero === 1 && roda.eixo)}
              strokeDasharray={horaEstimada ? '10 8' : undefined}
            />
          );
        })}
        <circle
          cx={CENTRO}
          cy={CENTRO}
          r={RAIOS.aspecto}
          className={roda.anel}
        />
        {mapa.aspectos.map((aspecto) => {
          const a = ponto(
            longitudeDe.get(aspecto.primeiro)!,
            RAIOS.aspecto,
            ascendente
          );
          const b = ponto(
            longitudeDe.get(aspecto.segundo)!,
            RAIOS.aspecto,
            ascendente
          );
          return (
            <line
              key={`${aspecto.primeiro}-${aspecto.segundo}`}
              x1={a.x.toFixed(2)}
              y1={a.y.toFixed(2)}
              x2={b.x.toFixed(2)}
              y2={b.y.toFixed(2)}
              className={cn(roda.aspecto, CLASSE_DO_ASPECTO[aspecto.aspecto])}
            />
          );
        })}
      </svg>
      <Signos ascendente={ascendente} />
      <Planetas
        planetas={mapa.planetas.map((p) => ({
          id: p.planeta,
          longitude: p.posicao.longitude,
        }))}
        ascendente={ascendente}
        raios={{ fora: RAIOS.planetaDeFora, dentro: RAIOS.planetaDeDentro }}
      />
    </Figura>
  );
}
