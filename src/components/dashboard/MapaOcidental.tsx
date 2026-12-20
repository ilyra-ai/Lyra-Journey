'use client';

import * as React from 'react';
import Image from 'next/image';

import { ComoLer } from '@/components/layout/GuiaDaTela';
import { ArteDoPlaneta } from '@/components/profile/ArteDoPlaneta';
import {
  acomodarPlanetas,
  casaDaLongitude,
  CENTRO,
  fatia,
  grauEMinuto,
  LADO_DA_RODA,
  ponto,
  RAIOS,
} from '@/lib/astrology/roda-ocidental';
import type { PlanetaTropical } from '@/lib/astrology/tropical';
import type { MapaOcidentalDoTitular } from '@/lib/astrology/tropical-do-perfil';
import {
  AREA_DA_CASA,
  CASA_EM_PALAVRAS_SIMPLES,
  CASAS,
  JEITO_DO_ASPECTO,
  JEITO_DO_PLANETA,
  PLANETAS,
} from '@/lib/lyra/conhecimento/mapa-ocidental';
import {
  type Signo,
  SIGNOS_OCIDENTAIS,
} from '@/lib/lyra/conhecimento/signos-ocidentais';
import { cn } from '@/lib/utils';

import styles from './MapaOcidental.module.css';
import { arteDoSigno } from './signos';

/**
 * Mapa ocidental interativo (tarefa 242): roda própria, com os signos e os
 * planetas ilustrados nas posições calculadas pelo motor. Os elementos da
 * roda são botões HTML sobre o desenho, para toque, teclado e leitor de tela;
 * as mesmas informações aparecem nas listas abaixo da roda.
 */

type Mapa = NonNullable<MapaOcidentalDoTitular['mapa']>;
type MapaSolar = Extract<Mapa, { sol: unknown }>;
type MapaCompleto = Exclude<Mapa, MapaSolar>;
type Planeta = MapaCompleto['planetas'][number];
type Aspecto = MapaCompleto['aspectos'][number];

type Escolha =
  | { tipo: 'planeta'; id: PlanetaTropical }
  | { tipo: 'signo'; id: Signo }
  | { tipo: 'casa'; id: number }
  | { tipo: 'aspecto'; id: string };

const SIGNOS = Object.keys(SIGNOS_OCIDENTAIS) as Signo[];
const ELEMENTO = {
  fogo: { classe: styles.fogo, emoji: '🔥', nome: 'Fogo' },
  terra: { classe: styles.terra, emoji: '🌿', nome: 'Terra' },
  ar: { classe: styles.ar, emoji: '💨', nome: 'Ar' },
  água: { classe: styles.agua, emoji: '💧', nome: 'Água' },
} as const;
const CLASSE_DO_ASPECTO: Record<string, string> = {
  conjunção: styles.conjuncao,
  sextil: styles.sextil,
  quadratura: styles.quadratura,
  trígono: styles.trigono,
  oposição: styles.oposicao,
};

const idDoAspecto = (a: Aspecto) => `${a.primeiro}-${a.aspecto}-${a.segundo}`;
const nomeDe = (planeta: PlanetaTropical) => PLANETAS[planeta].nome;
const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);
const listar = (itens: string[]) =>
  new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(itens);
const alternativas = (itens: readonly string[]) =>
  new Intl.ListFormat('pt-BR', { type: 'disjunction' }).format(itens);

/** Posição de um botão sobre o desenho, em porcentagem do quadrado. */
function lugar(longitude: number, raio: number, ascendente: number) {
  const { x, y } = ponto(longitude, raio, ascendente);
  // Arredondado para o servidor e o navegador escreverem o mesmo valor.
  return {
    left: `${((x / LADO_DA_RODA) * 100).toFixed(3)}%`,
    top: `${((y / LADO_DA_RODA) * 100).toFixed(3)}%`,
  };
}

/** Setas percorrem a roda; só um elemento dela entra na ordem do Tab. */
function andarComSetas(evento: React.KeyboardEvent<HTMLDivElement>) {
  const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
    evento.key
  ];
  if (!passo && evento.key !== 'Home' && evento.key !== 'End') return;
  const botoes = [
    ...evento.currentTarget.querySelectorAll<HTMLButtonElement>('button'),
  ];
  const atual = botoes.indexOf(document.activeElement as HTMLButtonElement);
  if (atual < 0) return;
  evento.preventDefault();
  const destino =
    evento.key === 'Home'
      ? 0
      : evento.key === 'End'
        ? botoes.length - 1
        : (atual + passo! + botoes.length) % botoes.length;
  botoes[destino].focus();
  botoes[destino].click();
}

function AnelDosSignos({
  ascendente,
  destacados,
}: {
  ascendente: number;
  destacados: readonly string[];
}) {
  return (
    <>
      {SIGNOS.map((signo, i) => (
        <path
          key={signo}
          d={fatia(i * 30, 30, RAIOS.fora, RAIOS.zodiaco, ascendente)}
          className={cn(
            styles.setor,
            ELEMENTO[SIGNOS_OCIDENTAIS[signo].elemento].classe
          )}
          data-ativo={destacados.includes(signo)}
        />
      ))}
      {Array.from({ length: 72 }, (_, i) => {
        const a = ponto(i * 5, RAIOS.zodiaco, ascendente);
        const b = ponto(
          i * 5,
          RAIOS.zodiaco - (i % 6 === 0 ? 0 : i % 2 === 0 ? 14 : 8),
          ascendente
        );
        return (
          <line
            key={i}
            x1={a.x.toFixed(2)}
            y1={a.y.toFixed(2)}
            x2={b.x.toFixed(2)}
            y2={b.y.toFixed(2)}
            className={styles.grau}
          />
        );
      })}
    </>
  );
}

function FundoDoCeu() {
  const id = React.useId().replace(/:/g, '');
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" className={styles.luzDoCentro} />
          <stop offset="100%" className={styles.bordaDoCeu} />
        </radialGradient>
      </defs>
      <circle cx={CENTRO} cy={CENTRO} r={RAIOS.zodiaco} fill={`url(#${id})`} />
      {/* Estrelas decorativas em posições fixas: não representam dados. */}
      {Array.from({ length: 34 }, (_, i) => {
        const { x, y } = ponto(i * 137.5, 60 + ((i * 83) % 290));
        return (
          <circle
            key={i}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={i % 5 === 0 ? 3 : 1.7}
            className={styles.estrela}
          />
        );
      })}
    </>
  );
}

function Selo({ children }: { children: React.ReactNode }) {
  return <span className={styles.selo}>{children}</span>;
}

function ListaDeAspectos({
  aspectos,
  escolha,
  escolher,
}: {
  aspectos: readonly Aspecto[];
  escolha: Escolha;
  escolher: (escolha: Escolha) => void;
}) {
  return (
    <ul className={styles.ligacoes}>
      {aspectos.map((aspecto) => {
        const id = idDoAspecto(aspecto);
        const jeito = JEITO_DO_ASPECTO[aspecto.aspecto];
        return (
          <li key={id}>
            <button
              type="button"
              className={cn(styles.ligacao, CLASSE_DO_ASPECTO[aspecto.aspecto])}
              aria-pressed={escolha.tipo === 'aspecto' && escolha.id === id}
              onClick={() => escolher({ tipo: 'aspecto', id })}
            >
              <span aria-hidden="true">{jeito.emoji}</span>
              <span>
                <strong>
                  {nomeDe(aspecto.primeiro)} e {nomeDe(aspecto.segundo)}
                </strong>{' '}
                {jeito.resumo}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function CartaoDaEscolha({
  mapa,
  escolha,
  escolher,
  horaEstimada,
}: {
  mapa: MapaCompleto;
  escolha: Escolha;
  escolher: (escolha: Escolha) => void;
  horaEstimada: boolean;
}) {
  const asc = mapa.ascendente;
  const casaDe = (planeta: Planeta) =>
    asc ? casaDaLongitude(planeta.posicao.longitude, asc.longitude) : null;

  if (escolha.tipo === 'planeta') {
    const planeta = mapa.planetas.find((p) => p.planeta === escolha.id)!;
    const jeito = JEITO_DO_PLANETA[planeta.planeta];
    const signo = SIGNOS_OCIDENTAIS[planeta.posicao.signo];
    const casa = casaDe(planeta);
    const ligacoes = mapa.aspectos.filter(
      (a) => a.primeiro === planeta.planeta || a.segundo === planeta.planeta
    );
    return (
      <>
        <div className={styles.topo}>
          <ArteDoPlaneta graha={planeta.planeta} className={styles.arte} />
          <div>
            <h3>
              {nomeDe(planeta.planeta)} em {planeta.posicao.signo}
            </h3>
            <p>
              <strong>
                {jeito.emoji} {jeito.palavra}
              </strong>
              : {jeito.papel}
            </p>
          </div>
        </div>
        <div className={styles.selos}>
          <Selo>
            {signo.simbolo}
            {'\uFE0E'} {grauEMinuto(planeta.posicao.grauNoSigno)} de{' '}
            {planeta.posicao.signo}
          </Selo>
          {casa ? (
            <Selo>
              🧭 Casa {casa}
              {horaEstimada ? ' (aproximada)' : ''}
            </Selo>
          ) : null}
          {planeta.retrogrado ? <Selo>℞ Retrógrado</Selo> : null}
        </div>
        <p>
          🌟 <strong>Seu ponto forte:</strong> {signo.forcas.join('; ')}.
        </p>
        <p>
          🌱 <strong>O que pode atrapalhar:</strong> {signo.atencao.join('; ')}.
        </p>
        {casa ? (
          <p>
            🧭 <strong>Onde aparece:</strong> {CASAS[casa - 1]}.
          </p>
        ) : null}
        {planeta.retrogrado ? (
          <p>
            ℞ <strong>Retrógrado:</strong> visto da Terra, ele parecia andar
            para trás. O tema pede mais reflexão antes de agir.
          </p>
        ) : null}
        {ligacoes.length > 0 ? (
          <>
            <h4>Com quem conversa</h4>
            <ListaDeAspectos
              aspectos={ligacoes}
              escolha={escolha}
              escolher={escolher}
            />
          </>
        ) : null}
      </>
    );
  }

  if (escolha.tipo === 'signo') {
    const signo = SIGNOS_OCIDENTAIS[escolha.id];
    const arte = arteDoSigno(escolha.id);
    const elemento = ELEMENTO[signo.elemento];
    const aqui = mapa.planetas.filter((p) => p.posicao.signo === escolha.id);
    return (
      <>
        <div className={styles.topo}>
          {arte ? <Image src={arte} alt="" className={styles.arte} /> : null}
          <div>
            <h3>{escolha.id}</h3>
            <p>
              {elemento.emoji} {elemento.nome} · regente {signo.regente}
            </p>
          </div>
        </div>
        <p>
          🌟 <strong>Forças:</strong> {signo.forcas.join('; ')}.
        </p>
        <p>
          🌱 <strong>O que pode atrapalhar:</strong> {signo.atencao.join('; ')}.
        </p>
        <p>
          🪐 <strong>No seu mapa:</strong>{' '}
          {aqui.length > 0
            ? `${listar(aqui.map((p) => nomeDe(p.planeta)))}.`
            : 'nenhum planeta neste signo. Ele faz parte de você mesmo assim.'}
        </p>
        {asc?.signo === escolha.id ? (
          <p>
            🌅 <strong>É o seu Ascendente</strong>
            {horaEstimada ? ' (aproximado)' : ''}: o jeito como você chega e
            começa as coisas.
          </p>
        ) : null}
        <p className={styles.pergunta}>💭 {signo.pergunta}</p>
      </>
    );
  }

  if (escolha.tipo === 'casa' && mapa.casas) {
    const casa = mapa.casas[escolha.id - 1];
    const aqui = mapa.planetas.filter((p) => casaDe(p) === escolha.id);
    const texto = CASA_EM_PALAVRAS_SIMPLES[escolha.id - 1];
    const signo = casa.cuspide.signo;
    return (
      <>
        <h3>
          <span aria-hidden="true">{texto.emoji}</span> Casa {escolha.id}:{' '}
          {AREA_DA_CASA[escolha.id - 1]}
        </h3>
        <p>{texto.oQueE}</p>
        <p>
          👉 <strong>No dia a dia:</strong> {texto.noDiaADia}.
        </p>
        <p>
          🌟 <strong>Seu jeito nesta área:</strong> {signo}
          {horaEstimada ? ' (aproximado)' : ''}, com{' '}
          {SIGNOS_OCIDENTAIS[signo].forcas.join('; ')}.
        </p>
        {aqui.length > 0 ? (
          <>
            <p>
              🪐 <strong>Quem mora aqui no seu mapa:</strong>
            </p>
            <ul className={styles.moradores}>
              {aqui.map((p) => (
                <li key={p.planeta}>
                  {JEITO_DO_PLANETA[p.planeta].emoji}{' '}
                  <strong>{nomeDe(p.planeta)}</strong>:{' '}
                  {JEITO_DO_PLANETA[p.planeta].papel}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            🪐 <strong>Nenhum planeta mora aqui.</strong> É comum e não quer
            dizer que falte algo nesta área.
          </p>
        )}
        <p className={styles.pergunta}>💭 {texto.pergunta}</p>
      </>
    );
  }

  const aspecto = mapa.aspectos.find((a) => idDoAspecto(a) === escolha.id);
  if (!aspecto) return null;
  const jeito = JEITO_DO_ASPECTO[aspecto.aspecto];
  return (
    <>
      <div className={styles.topo}>
        <ArteDoPlaneta graha={aspecto.primeiro} className={styles.arteDoPar} />
        <ArteDoPlaneta graha={aspecto.segundo} className={styles.arteDoPar} />
        <h3>
          {nomeDe(aspecto.primeiro)} e {nomeDe(aspecto.segundo)} {jeito.resumo}
        </h3>
      </div>
      <div className={styles.selos}>
        <Selo>
          {jeito.emoji} {maiuscula(aspecto.aspecto)}
        </Selo>
        <Selo>
          Diferença do ângulo exato:{' '}
          {aspecto.orbe.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}°
        </Selo>
      </div>
      <p>{jeito.frase}</p>
      {[aspecto.primeiro, aspecto.segundo].map((planeta) => (
        <p key={planeta}>
          {JEITO_DO_PLANETA[planeta].emoji} <strong>{nomeDe(planeta)}:</strong>{' '}
          {JEITO_DO_PLANETA[planeta].papel}.
        </p>
      ))}
    </>
  );
}

/** Só com a data: o signo do Sol, sem posição inventada para o resto. */
function RodaSolar({ mapa }: { mapa: MapaSolar }) {
  const signos = mapa.sol.signosPossiveis;
  return (
    <div className={styles.mapa}>
      <div
        className={styles.roda}
        role="img"
        aria-label={`Roda dos signos com destaque para ${alternativas(signos)}`}
      >
        <svg
          viewBox={`0 0 ${LADO_DA_RODA} ${LADO_DA_RODA}`}
          aria-hidden="true"
          focusable="false"
        >
          <FundoDoCeu />
          <AnelDosSignos ascendente={0} destacados={signos} />
        </svg>
        {SIGNOS.map((signo, i) => {
          const arte = arteDoSigno(signo);
          return (
            <span
              key={signo}
              className={cn(styles.ponto, styles.signo)}
              data-apagado={!signos.includes(signo)}
              style={lugar(i * 30 + 15, RAIOS.signo, 0)}
            >
              {arte ? <Image src={arte} alt="" sizes="64px" /> : null}
            </span>
          );
        })}
        <ArteDoPlaneta graha="sol" className={styles.solNoCentro} />
      </div>
      <div className={styles.cartao}>
        <h3>
          ☀️ Sol em {alternativas(signos)}
          {signos.length > 1 ? '?' : ''}
        </h3>
        {signos.length > 1 ? (
          <p>
            Você nasceu num dia em que o Sol mudou de signo. Sem a hora e a
            cidade, não dá para saber qual dos dois é o seu.
          </p>
        ) : (
          <p>
            🌟 <strong>Seu ponto forte:</strong>{' '}
            {SIGNOS_OCIDENTAIS[signos[0]].forcas.join('; ')}.
          </p>
        )}
        <p>
          🔒 <strong>Para ver o mapa inteiro:</strong> complete a hora e a
          cidade de nascimento no seu perfil. Sem elas, a Lua, o Ascendente e as
          casas seriam um chute, e a Lyra não inventa.
        </p>
      </div>
    </div>
  );
}

function RodaCompleta({
  mapa,
  horaEstimada,
}: {
  mapa: MapaCompleto;
  horaEstimada: boolean;
}) {
  const [escolha, setEscolha] = React.useState<Escolha>({
    tipo: 'planeta',
    id: 'sol',
  });
  const cartao = React.useRef<HTMLDivElement>(null);
  // No celular a explicação fica abaixo da roda: ela vem para a tela.
  const escolher = (nova: Escolha) => {
    setEscolha(nova);
    requestAnimationFrame(() =>
      cartao.current?.scrollIntoView({ block: 'nearest' })
    );
  };
  const asc = mapa.ascendente?.longitude ?? 0;
  const planetas = acomodarPlanetas(
    mapa.planetas.map((p) => ({ ...p, longitude: p.posicao.longitude })),
    mapa.ascendente?.longitude ?? null
  ).map((p) => ({
    ...p,
    raio: p.faixa === 'fora' ? RAIOS.planetaDeFora : RAIOS.planetaDeDentro,
  }));
  const longitudeDe = new Map(
    mapa.planetas.map((p) => [p.planeta, p.posicao.longitude])
  );
  const aspectosEmFoco = mapa.aspectos.filter((a) =>
    escolha.tipo === 'aspecto'
      ? idDoAspecto(a) === escolha.id
      : escolha.tipo === 'planeta' &&
        (a.primeiro === escolha.id || a.segundo === escolha.id)
  );
  const focoEmLigacoes =
    escolha.tipo === 'planeta' || escolha.tipo === 'aspecto';
  const planetasEmFoco = new Set<PlanetaTropical>(
    escolha.tipo === 'planeta'
      ? [escolha.id]
      : escolha.tipo === 'signo'
        ? mapa.planetas
            .filter((p) => p.posicao.signo === escolha.id)
            .map((p) => p.planeta)
        : escolha.tipo === 'casa'
          ? mapa.planetas
              .filter(
                (p) => casaDaLongitude(p.posicao.longitude, asc) === escolha.id
              )
              .map((p) => p.planeta)
          : []
  );
  for (const a of aspectosEmFoco) {
    planetasEmFoco.add(a.primeiro);
    planetasEmFoco.add(a.segundo);
  }
  const signoEmFoco =
    escolha.tipo === 'signo'
      ? escolha.id
      : escolha.tipo === 'planeta'
        ? mapa.planetas.find((p) => p.planeta === escolha.id)?.posicao.signo
        : undefined;
  const ativo = (tipo: Escolha['tipo'], id: string | number) =>
    escolha.tipo === tipo && escolha.id === id;
  // Com uma ligação escolhida, nenhum botão da roda está ativo: o Tab entra
  // pelo Sol.
  const entraNoTab = (tipo: Escolha['tipo'], id: string | number) =>
    ativo(tipo, id) ||
    (escolha.tipo === 'aspecto' && tipo === 'planeta' && id === 'sol')
      ? 0
      : -1;

  return (
    <>
      <div className={styles.mapa}>
        <div
          className={styles.roda}
          role="group"
          aria-label="Roda do seu mapa ocidental. Use as setas para percorrer planetas, signos e casas."
          onKeyDown={andarComSetas}
          data-hora-estimada={horaEstimada}
        >
          <svg
            viewBox={`0 0 ${LADO_DA_RODA} ${LADO_DA_RODA}`}
            aria-hidden="true"
            focusable="false"
          >
            <FundoDoCeu />
            <AnelDosSignos
              ascendente={asc}
              destacados={signoEmFoco ? [signoEmFoco] : []}
            />
            {mapa.casas?.map(({ numero, cuspide }) => {
              const a = ponto(cuspide.longitude, RAIOS.zodiaco, asc);
              const b = ponto(cuspide.longitude, RAIOS.aspecto, asc);
              return (
                <React.Fragment key={numero}>
                  <path
                    d={fatia(
                      cuspide.longitude,
                      30,
                      RAIOS.zodiaco,
                      RAIOS.aspecto,
                      asc
                    )}
                    className={styles.casa}
                    data-ativo={ativo('casa', numero)}
                    // A área inteira da casa responde ao toque; o teclado e o
                    // leitor de tela usam o botão do número (tarefa 305).
                    onClick={() => escolher({ tipo: 'casa', id: numero })}
                  />
                  <line
                    x1={a.x.toFixed(2)}
                    y1={a.y.toFixed(2)}
                    x2={b.x.toFixed(2)}
                    y2={b.y.toFixed(2)}
                    className={cn(styles.cuspide, numero === 1 && styles.eixo)}
                  />
                </React.Fragment>
              );
            })}
            <circle
              cx={CENTRO}
              cy={CENTRO}
              r={RAIOS.aspecto}
              className={styles.anel}
            />
            {mapa.aspectos.map((aspecto) => {
              const a = ponto(
                longitudeDe.get(aspecto.primeiro)!,
                RAIOS.aspecto,
                asc
              );
              const b = ponto(
                longitudeDe.get(aspecto.segundo)!,
                RAIOS.aspecto,
                asc
              );
              const id = idDoAspecto(aspecto);
              const emFoco = aspectosEmFoco.includes(aspecto);
              return (
                <line
                  key={id}
                  x1={a.x.toFixed(2)}
                  y1={a.y.toFixed(2)}
                  x2={b.x.toFixed(2)}
                  y2={b.y.toFixed(2)}
                  className={cn(
                    styles.aspecto,
                    CLASSE_DO_ASPECTO[aspecto.aspecto]
                  )}
                  data-foco={emFoco}
                  data-apagado={focoEmLigacoes && !emFoco}
                />
              );
            })}
            {planetas.map((p) => {
              const exato = ponto(p.longitude, RAIOS.zodiaco - 4, asc);
              const perto = ponto(p.posicaoNoDesenho, p.raio + 40, asc);
              const dentro = ponto(p.longitude, RAIOS.aspecto, asc);
              return (
                <g key={p.planeta} className={styles.marca}>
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
                  <circle
                    cx={dentro.x.toFixed(2)}
                    cy={dentro.y.toFixed(2)}
                    r="5"
                  />
                </g>
              );
            })}
          </svg>
          {planetas.map((p) => (
            <button
              key={p.planeta}
              type="button"
              className={cn(styles.ponto, styles.planeta)}
              style={lugar(p.posicaoNoDesenho, p.raio, asc)}
              aria-label={`${nomeDe(p.planeta)} em ${p.posicao.signo}${p.retrogrado ? ', retrógrado' : ''}`}
              title={`${nomeDe(p.planeta)} em ${p.posicao.signo}`}
              aria-pressed={ativo('planeta', p.planeta)}
              tabIndex={entraNoTab('planeta', p.planeta)}
              data-apagado={
                planetasEmFoco.size > 0 && !planetasEmFoco.has(p.planeta)
              }
              onClick={() => escolher({ tipo: 'planeta', id: p.planeta })}
            >
              <ArteDoPlaneta graha={p.planeta} className={styles.globo} />
              {p.retrogrado ? (
                <span className={styles.retrogrado} aria-hidden="true">
                  ℞
                </span>
              ) : null}
            </button>
          ))}
          {SIGNOS.map((signo, i) => {
            const arte = arteDoSigno(signo);
            return (
              <button
                key={signo}
                type="button"
                className={cn(styles.ponto, styles.signo)}
                style={lugar(i * 30 + 15, RAIOS.signo, asc)}
                aria-label={`Signo de ${signo}`}
                title={signo}
                aria-pressed={ativo('signo', signo)}
                tabIndex={entraNoTab('signo', signo)}
                onClick={() => escolher({ tipo: 'signo', id: signo })}
              >
                {arte ? <Image src={arte} alt="" sizes="64px" /> : null}
              </button>
            );
          })}
          {mapa.casas?.map(({ numero, cuspide }) => (
            <button
              key={numero}
              type="button"
              className={cn(styles.ponto, styles.numero)}
              style={lugar(cuspide.longitude + 15, RAIOS.casa, asc)}
              aria-label={`Casa ${numero}: ${AREA_DA_CASA[numero - 1]}`}
              title={`Casa ${numero}: ${AREA_DA_CASA[numero - 1]}`}
              aria-pressed={ativo('casa', numero)}
              tabIndex={entraNoTab('casa', numero)}
              onClick={() => escolher({ tipo: 'casa', id: numero })}
            >
              {numero}
            </button>
          ))}
          {mapa.ascendente ? (
            <span className={styles.ascendente} aria-hidden="true">
              ASC
            </span>
          ) : null}
        </div>
        <div ref={cartao} className={styles.cartao} aria-live="polite">
          <CartaoDaEscolha
            mapa={mapa}
            escolha={escolha}
            escolher={escolher}
            horaEstimada={horaEstimada}
          />
        </div>
      </div>

      <section className={styles.bloco}>
        <h3>Seus planetas</h3>
        <ul className={styles.planetas}>
          {mapa.planetas.map((p) => (
            <li key={p.planeta}>
              <button
                type="button"
                className={styles.linha}
                aria-pressed={ativo('planeta', p.planeta)}
                onClick={() => escolher({ tipo: 'planeta', id: p.planeta })}
              >
                <ArteDoPlaneta
                  graha={p.planeta}
                  className={styles.arteDaLista}
                />
                <span>
                  <strong>{nomeDe(p.planeta)}</strong> em {p.posicao.signo}
                  <small>
                    {grauEMinuto(p.posicao.grauNoSigno)}
                    {mapa.ascendente
                      ? ` · casa ${casaDaLongitude(p.posicao.longitude, asc)}`
                      : ''}
                    {p.retrogrado ? ' · retrógrado' : ''}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {mapa.casas ? (
        <section className={styles.bloco}>
          <h3>As 12 casas: áreas da sua vida</h3>
          <ul className={styles.planetas}>
            {mapa.casas.map(({ numero }) => (
              <li key={numero}>
                <button
                  type="button"
                  className={styles.linha}
                  aria-pressed={ativo('casa', numero)}
                  onClick={() => escolher({ tipo: 'casa', id: numero })}
                >
                  <span className={styles.emojiDaCasa} aria-hidden="true">
                    {CASA_EM_PALAVRAS_SIMPLES[numero - 1].emoji}
                  </span>
                  <span>
                    <strong>{AREA_DA_CASA[numero - 1]}</strong>
                    <small>Casa {numero}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {mapa.aspectos.length > 0 ? (
        <section className={styles.bloco}>
          <h3>Como eles conversam</h3>
          <ListaDeAspectos
            aspectos={mapa.aspectos}
            escolha={escolha}
            escolher={escolher}
          />
        </section>
      ) : null}
    </>
  );
}

export function MapaOcidental({
  mapa,
  leitura,
  horaEstimada,
}: Pick<MapaOcidentalDoTitular, 'mapa' | 'leitura' | 'horaEstimada'>) {
  if (!mapa || !leitura) return null;
  if ('sol' in mapa) return <RodaSolar mapa={mapa} />;
  return (
    <div>
      {horaEstimada ? (
        <p className={styles.aviso}>
          🕰️ <strong>Hora de nascimento estimada.</strong> O Ascendente, as
          casas e o grau da Lua são aproximados. As linhas das casas aparecem
          tracejadas.
        </p>
      ) : null}
      {!mapa.ascendente ? (
        <p className={styles.aviso}>
          🧊 <strong>Nascimento perto do polo.</strong> Nessa latitude, este
          mapa não calcula o Ascendente nem as casas. Os signos e os planetas
          estão completos.
        </p>
      ) : null}
      <ComoLer titulo="Como ler a roda">
        <p>
          O anel de fora mostra os 12 <strong>signos</strong>: o jeito. As
          esferas são os <strong>planetas</strong> no dia em que você nasceu: a
          parte de você.
          {mapa.casas ? (
            <>
              {' '}
              As 12 fatias numeradas são as <strong>casas</strong>: cada uma é
              uma área da vida. Toque em uma fatia para saber de qual.
            </>
          ) : null}
        </p>
        <p>
          As linhas do meio ligam planetas que conversam entre si. Linha cheia:
          andam juntos ou fluem bem. Linha tracejada: se ajudam, se desafiam ou
          buscam equilíbrio. Toque em qualquer parte para entender.
        </p>
      </ComoLer>
      <RodaCompleta mapa={mapa} horaEstimada={horaEstimada} />
      <p className={styles.nota}>
        Posições astronômicas calculadas no zodíaco tropical, com casas iguais.
        O significado é simbólico, um convite à reflexão.
      </p>
    </div>
  );
}
