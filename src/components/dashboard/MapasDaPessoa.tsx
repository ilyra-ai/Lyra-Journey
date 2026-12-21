'use client';

import * as React from 'react';
import Image from 'next/image';

import { ArteDoPlaneta, PALETAS } from '@/components/profile/ArteDoPlaneta';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import {
  acomodarPlanetas,
  CENTRO,
  fatia,
  LADO_DA_RODA,
  ponto,
  RAIOS,
} from '@/lib/astrology/roda-ocidental';
import {
  atributosDaDica,
  casaDoSigno,
  dicaDaCasa,
  dicaDoAstro,
  dicaDoSigno,
} from '@/lib/astrology/dicas-da-roda';
import { acomodarNosSignos, esquerdaDaRoda } from '@/lib/astrology/roda-vedica';
import type { MapaNatalJson } from '@/lib/astrology/serializacao';
import type { MapaOcidentalDoTitular } from '@/lib/astrology/tropical-do-perfil';
import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import {
  moduladoresDoMomento,
  SA_MINIMO,
  tetoDoMomento,
} from '@/lib/lyra/score-de-acao';
import { cn } from '@/lib/utils';

import { DicaDaRoda } from './DicaDaRoda';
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
 * em cada parte existe o mapa completo, em "Saber mais".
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
      {/* Passar o mouse, ou tocar, mostra o nome e uma frase (tarefa 310). */}
      <DicaDaRoda className={styles.desenho} role="img" aria-label={rotulo}>
        {children}
      </DicaDaRoda>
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

/** Símbolo tradicional de cada astro; o ascendente é o L de Lagna. */
const SIMBOLO: Record<string, string> = {
  lagna: 'L',
  sol: '☉',
  lua: '☽',
  marte: '♂',
  mercurio: '☿',
  jupiter: '♃',
  venus: '♀',
  saturno: '♄',
  rahu: '☊',
  ketu: '☋',
  urano: '♅',
  netuno: '♆',
  plutao: '♇',
};
/** Esferas escuras pedem símbolo claro. */
const SIMBOLO_CLARO = new Set(['marte', 'saturno', 'rahu', 'netuno', 'plutao']);
/** O ascendente usa o dourado da Lyra. */
const DOURADO = { claro: '#fff8dc', medio: '#f0d98a', escuro: '#a87f2c' };
/** Desenha o símbolo como texto, nunca como emoji colorido. */
const COMO_TEXTO = '\uFE0E';

type Externos = PainelCelestial['externos'];

export function MapaVedicoDaPessoa({
  mapa,
  externos,
}: {
  mapa: Mapa;
  externos: Externos;
}) {
  const id = React.useId().replace(/:/g, '');
  const lagna = mapa.lagna;
  const esquerda = esquerdaDaRoda(lagna?.indiceDoSigno ?? 0);
  const astros = acomodarNosSignos([
    ...(lagna
      ? [
          {
            id: 'lagna',
            longitude: lagna.longitude,
            grau: lagna.grau,
            retrogrado: false,
          },
        ]
      : []),
    ...mapa.planetas.map((p) => ({
      id: p.graha as string,
      longitude: p.longitude,
      grau: p.grau,
      // Rahu e Ketu quase sempre recuam: marcar não acrescenta nada.
      retrogrado: p.retrogrado && p.graha !== 'rahu' && p.graha !== 'ketu',
    })),
    ...externos.map((p) => ({
      id: p.planeta as string,
      longitude: p.longitude,
      grau: p.grau,
      retrogrado: p.retrogrado,
    })),
  ]);
  return (
    <Figura
      rotulo={`Seu mapa védico: ${lagna ? `ascendente em ${lagna.signo} ${lagna.grau}, ` : ''}${mapa.planetas
        .map((p) => `${nomeCurto(p.nome)} em ${p.signo} ${p.grau}`)
        .join(
          ', '
        )}, ${externos.map((p) => `${p.nome} em ${p.signo}`).join(', ')}`}
      legenda={
        <>
          {lagna
            ? `Ascendente (L) em ${lagna.signo}, no alto, e Lua em ${mapa.lua.signo}. `
            : null}
          O número é o grau no signo. Rahu ☊{COMO_TEXTO} e Ketu ☋{COMO_TEXTO}{' '}
          pelo nodo verdadeiro. {avisoDaHora(mapa)}
        </>
      }
    >
      <svg
        viewBox={CAIXA}
        aria-hidden="true"
        focusable="false"
        className={styles.rodaVedica}
      >
        <defs>
          {astros.map(({ id: astro }) => {
            const cor = PALETAS[astro] ?? DOURADO;
            return (
              <radialGradient
                key={astro}
                id={`${id}-${astro}`}
                cx="36%"
                cy="32%"
                r="78%"
              >
                <stop offset="0%" stopColor={cor.claro} />
                <stop offset="55%" stopColor={cor.medio} />
                <stop offset="100%" stopColor={cor.escuro} />
              </radialGradient>
            );
          })}
        </defs>
        <FundoDoCeu />
        <AnelDosSignos
          ascendente={esquerda}
          destacados={lagna ? [lagna.signo] : []}
        />
        {lagna ? (
          <path
            d={fatia(lagna.indiceDoSigno * 30, 30, RAIOS.zodiaco, 60, esquerda)}
            className={styles.signoDoLagna}
          />
        ) : null}
        {SIGNOS.map((signo, i) => {
          const a = ponto(i * 30, RAIOS.zodiaco, esquerda);
          const b = ponto(i * 30, 60, esquerda);
          return (
            <line
              key={signo}
              x1={a.x.toFixed(2)}
              y1={a.y.toFixed(2)}
              x2={b.x.toFixed(2)}
              y2={b.y.toFixed(2)}
              className={styles.divisa}
            />
          );
        })}
        <circle cx={CENTRO} cy={CENTRO} r="60" className={styles.miolo} />
        {lagna ? (
          <NumerosDasCasas
            meios={meiosPorSigno(lagna.indiceDoSigno)}
            raio={128}
            giro={esquerda}
          />
        ) : null}
        {SIGNOS.map((signo, i) => (
          <path
            key={`alvo-${signo}`}
            d={fatia(i * 30, 30, RAIOS.fora, 60, esquerda)}
            className={styles.alvo}
            {...atributosDaDica(
              dicaDoSigno(
                i,
                lagna ? casaDoSigno(i, lagna.indiceDoSigno) : undefined
              )
            )}
          />
        ))}
        {astros.map((astro) => {
          const exato = ponto(astro.longitude, RAIOS.zodiaco, esquerda);
          const esfera = ponto(astro.posicaoNoDesenho, 322, esquerda);
          const grau = ponto(
            astro.posicaoNoDesenho,
            astro.baixo ? 206 : 256,
            esquerda
          );
          return (
            <g
              key={astro.id}
              className={styles.astro}
              {...atributosDaDica(dicaDoAstro(astro.id, astro.grau))}
            >
              <circle
                cx={exato.x.toFixed(1)}
                cy={exato.y.toFixed(1)}
                r="6"
                className={styles.marca}
              />
              <circle
                cx={esfera.x.toFixed(1)}
                cy={esfera.y.toFixed(1)}
                r="28"
                fill={`url(#${id}-${astro.id})`}
                className={styles.esfera}
              />
              <text
                x={esfera.x.toFixed(1)}
                y={esfera.y.toFixed(1)}
                fontSize="37"
                className={styles.simboloDoAstro}
                data-claro={SIMBOLO_CLARO.has(astro.id)}
              >
                {SIMBOLO[astro.id]}
                {COMO_TEXTO}
              </text>
              <text
                x={grau.x.toFixed(1)}
                y={grau.y.toFixed(1)}
                fontSize="42"
                className={styles.grau}
              >
                {Number.parseInt(astro.grau, 10)}
                {astro.retrogrado ? '℞' : ''}
              </text>
            </g>
          );
        })}
      </svg>
      <Signos
        ascendente={esquerda}
        casaDe={lagna ? (i) => casaDoSigno(i, lagna.indiceDoSigno) : undefined}
      />
    </Figura>
  );
}

/**
 * Número de cada casa no meio da sua fatia (tarefa 388). `meios` traz a
 * longitude do meio da casa 1 até a 12; `raio` é a faixa livre de cada roda.
 */
function NumerosDasCasas({
  meios,
  raio,
  giro,
}: {
  meios: readonly number[];
  raio: number;
  giro: number;
}) {
  return (
    <g className={styles.casas}>
      {meios.map((meio, i) => {
        const lugarDoNumero = ponto(meio, raio, giro);
        return (
          <text
            key={i}
            x={lugarDoNumero.x.toFixed(1)}
            y={lugarDoNumero.y.toFixed(1)}
            fontSize="34"
            className={styles.numeroDaCasa}
          >
            {i + 1}
          </text>
        );
      })}
    </g>
  );
}

/** Casas inteiras (um signo cada), contadas do signo do ascendente. */
const meiosPorSigno = (indiceDoAscendente: number) =>
  Array.from({ length: 12 }, (_, i) => (indiceDoAscendente + i) * 30 + 15);

/* ------------------------------------------------- Samādhi e Quântico */

function Signos({
  ascendente,
  casaDe,
}: {
  ascendente: number;
  /** No védico, a casa inteira de cada signo entra na dica. */
  casaDe?: (indice: number) => number;
}) {
  return SIGNOS.map((signo, i) => {
    const arte = arteDoSigno(signo);
    return (
      <span
        key={signo}
        className={cn(roda.ponto, roda.signo)}
        style={lugar(i * 30 + 15, RAIOS.signo, ascendente)}
        {...atributosDaDica(dicaDoSigno(i, casaDe?.(i)))}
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
      {...atributosDaDica(dicaDoAstro(p.id))}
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
        {mapa.lagna ? (
          <NumerosDasCasas
            meios={meiosPorSigno(mapa.lagna.indiceDoSigno)}
            raio={220}
            giro={ascendente}
          />
        ) : null}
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
        {mapa.casas?.map(({ numero, cuspide }, i, casas) => {
          const fim = casas[(i + 1) % casas.length]!.cuspide.longitude;
          const largura = (fim - cuspide.longitude + 360) % 360;
          return (
            <path
              key={`alvo-${numero}`}
              d={fatia(
                cuspide.longitude,
                largura,
                RAIOS.zodiaco,
                RAIOS.aspecto,
                ascendente
              )}
              className={styles.alvo}
              {...atributosDaDica(dicaDaCasa(numero))}
            />
          );
        })}
        <circle
          cx={CENTRO}
          cy={CENTRO}
          r={RAIOS.aspecto}
          className={roda.anel}
        />
        {mapa.casas ? (
          <NumerosDasCasas
            meios={mapa.casas.map(({ cuspide }, i, casas) => {
              const fim = casas[(i + 1) % casas.length]!.cuspide.longitude;
              return (
                cuspide.longitude + ((fim - cuspide.longitude + 360) % 360) / 2
              );
            })}
            raio={RAIOS.casa + 10}
            giro={ascendente}
          />
        ) : null}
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
