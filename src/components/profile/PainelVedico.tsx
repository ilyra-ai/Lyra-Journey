'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SIGLA_DO_GRAHA } from '@/lib/astrology/astrolabio';
import {
  type IntervaloDoDasha,
  NIVEIS_DO_DASHA,
  subperiodos,
} from '@/lib/astrology/dasha-niveis';
import type { PainelVedicoJson } from '@/lib/astrology/painel-vedico';
import type { Graha } from '@/lib/astrology/sideral';
import {
  CASAS_INFO,
  GRAHAS_INFO,
  SIGNOS_INFO,
  TEMA_DO_DASHA,
} from '@/lib/lyra/conhecimento/jyotish';
import { arteDoSigno } from '@/components/dashboard/signos';
import { cn } from '@/lib/utils';

import { ArteDoPlaneta } from './ArteDoPlaneta';

/**
 * Painel védico completo (tarefa 243): o que um software de Jyotish mostra ao
 * lado da roda, calculado pelo motor do app. Posições com segundos de arco,
 * velocidade, dignidade, relação com o regente e Chara Karakas; os 16 vargas
 * numa carta do sul da Índia; e o Vimshottari em até cinco níveis.
 */

type Variante = React.ComponentProps<typeof Badge>['variant'];

const VARIANTE_DA_DIGNIDADE: Record<string, Variante> = {
  exaltado: 'success',
  moolatrikona: 'success',
  proprio: 'golden',
  'grande-amigo': 'cosmic',
  amigo: 'cosmic',
  neutro: 'secondary',
  inimigo: 'warning',
  'grande-inimigo': 'warning',
  debilitado: 'destructive',
};

/** Três letras de cada signo para a carta; o nome inteiro vai no rótulo. */
const SIGLA_DO_SIGNO = [
  'Ári',
  'Tou',
  'Gêm',
  'Cân',
  'Leã',
  'Vir',
  'Lib',
  'Esc',
  'Sag',
  'Cap',
  'Aqu',
  'Pei',
];

const NOME_DO_SIGNO = [
  'Áries',
  'Touro',
  'Gêmeos',
  'Câncer',
  'Leão',
  'Virgem',
  'Libra',
  'Escorpião',
  'Sagitário',
  'Capricórnio',
  'Aquário',
  'Peixes',
];

/**
 * Carta do sul da Índia: os signos ficam fixos (Peixes no canto superior
 * esquerdo, seguindo no sentido horário) e o centro (2 × 2) mostra o varga.
 * Com o centro posicionado explicitamente, a grade encaixa os 12 signos ao
 * redor nesta ordem de leitura (linha a linha).
 */
const ORDEM_DO_SUL = [11, 0, 1, 2, 10, 3, 9, 4, 8, 7, 6, 5];

function dataBr(data: Date | string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(typeof data === 'string' ? new Date(data) : data);
}

function maiuscula(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function velocidade(valor: number) {
  return `${valor > 0 ? '+' : ''}${valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })}°/dia`;
}

/** Explicação curta, para quem nunca leu um mapa védico. */
function ComoLer({ children }: { children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border border-border bg-secondary/40 px-3 py-2 text-sm leading-6">
      <summary className="cursor-pointer font-medium text-foreground marker:text-muted-foreground">
        Como ler esta parte
      </summary>
      <div className="mt-2 space-y-2 text-muted-foreground">{children}</div>
    </details>
  );
}

/** Emoji, palavra-chave e o "papel" de cada astro, em linguagem simples. */
const JEITO_DO_GRAHA: Record<
  string,
  { emoji: string; palavra: string; papel: string }
> = {
  sol: { emoji: '☀️', palavra: 'Essência', papel: 'quem você é no fundo' },
  lua: { emoji: '🌙', palavra: 'Emoções', papel: 'o que você sente' },
  marte: { emoji: '🔥', palavra: 'Ação', papel: 'como você age e luta' },
  mercurio: { emoji: '💬', palavra: 'Mente', papel: 'como você pensa e fala' },
  jupiter: { emoji: '🎓', palavra: 'Sabedoria', papel: 'onde você cresce' },
  venus: { emoji: '💖', palavra: 'Amor', papel: 'como você ama e aprecia' },
  saturno: { emoji: '⏳', palavra: 'Disciplina', papel: 'onde você amadurece' },
  rahu: {
    emoji: '🐉',
    palavra: 'Desejo',
    papel: 'o que você busca nesta vida',
  },
  ketu: {
    emoji: '🕊️',
    palavra: 'Desapego',
    papel: 'o que você já sabe e solta',
  },
};

/** Emoji e frase curta da dignidade, para quem não conhece o termo. */
const JEITO_DA_DIGNIDADE: Record<string, { emoji: string; frase: string }> = {
  exaltado: {
    emoji: '🌟',
    frase: 'no auge: mostra o melhor de si com facilidade',
  },
  moolatrikona: {
    emoji: '💪',
    frase: 'muito forte: trabalha com firmeza e foco',
  },
  proprio: { emoji: '👑', frase: 'em casa: age com naturalidade e autonomia' },
  'grande-amigo': { emoji: '🤗', frase: 'muito bem acolhido neste signo' },
  amigo: { emoji: '🙂', frase: 'bem acolhido neste signo' },
  neutro: { emoji: '😐', frase: 'nem ajudado nem atrapalhado pelo signo' },
  inimigo: { emoji: '😕', frase: 'um pouco desconfortável: rende com esforço' },
  'grande-inimigo': {
    emoji: '😣',
    frase: 'desconfortável: pede paciência e consciência',
  },
  debilitado: {
    emoji: '🥀',
    frase: 'ponto de aprendizado: pede prática para dar o seu melhor',
  },
};

function SeloDoSigno({
  signo,
  tamanho = 'h-9 w-9',
}: {
  signo: string;
  tamanho?: string;
}) {
  const arte = arteDoSigno(signo);
  return arte ? (
    <Image
      src={arte}
      alt=""
      className={cn(tamanho, 'shrink-0 object-contain')}
    />
  ) : null;
}

function CartaoDoAstro({
  planeta,
}: {
  planeta: PainelVedicoJson['planetas'][number];
}) {
  const jeito = JEITO_DO_GRAHA[planeta.graha];
  const info = GRAHAS_INFO[planeta.graha as Graha];
  const casa = planeta.casa ? CASAS_INFO[planeta.casa - 1] : null;
  // "No signo" (OWN, ENM…) como nos softwares de Jyotish; exaltação,
  // moolatrikona e queda aparecem à parte, como força do astro.
  const noSigno = planeta.noSigno
    ? JEITO_DA_DIGNIDADE[planeta.noSigno.codigo]
    : null;
  const forca =
    planeta.dignidade &&
    ['exaltado', 'moolatrikona', 'debilitado'].includes(
      planeta.dignidade.codigo
    )
      ? planeta.dignidade
      : null;
  const jeitoDaForca = forca ? JEITO_DA_DIGNIDADE[forca.codigo] : null;
  const [nome, sanscrito] = planeta.nome.replace(')', '').split(' (');
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
      <div className="flex items-center gap-3">
        <ArteDoPlaneta graha={planeta.graha} className="h-14 w-14" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-6 text-foreground">
            {jeito?.emoji} {nome}
            {sanscrito ? (
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                {sanscrito}
              </span>
            ) : null}
          </p>
          {jeito ? (
            <p className="text-sm text-muted-foreground">
              <strong className="font-semibold text-primary">
                {jeito.palavra}
              </strong>
              {' · '}
              {jeito.papel}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl bg-secondary/60 px-3 py-2">
        <SeloDoSigno signo={planeta.signo} />
        <p className="min-w-0 text-sm leading-5 text-foreground">
          em <strong className="font-semibold">{planeta.signo}</strong>{' '}
          <span className="tabular-nums text-muted-foreground">
            {planeta.grau}
          </span>
          <span className="block text-xs text-muted-foreground">
            ✨ estrela-guia {planeta.nakshatra} (pada {planeta.pada})
          </span>
        </p>
      </div>
      {casa && planeta.casa ? (
        <p className="text-sm leading-6 text-foreground">
          🧭 <strong className="font-semibold">Casa {planeta.casa}</strong>:{' '}
          {casa.temas}.
        </p>
      ) : null}
      {info ? (
        <p className="text-sm leading-6 text-muted-foreground">
          Representa {info.significa}. Floresce quando você consegue{' '}
          {info.florescer}.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {noSigno && planeta.noSigno ? (
          <Badge
            variant={VARIANTE_DA_DIGNIDADE[planeta.noSigno.codigo]}
            title={`No signo: ${noSigno.frase}`}
          >
            {noSigno.emoji} {planeta.noSigno.nome}{' '}
            <span className="opacity-70">{planeta.noSigno.sigla}</span>
          </Badge>
        ) : null}
        {forca && jeitoDaForca ? (
          <Badge
            variant={VARIANTE_DA_DIGNIDADE[forca.codigo]}
            title={jeitoDaForca.frase}
          >
            {jeitoDaForca.emoji} {forca.nome}
          </Badge>
        ) : null}
        {planeta.retrogrado ? (
          <Badge
            variant="warning"
            title="Andando para trás no céu: o tema pede revisão"
          >
            ℞ Retrógrado
          </Badge>
        ) : null}
        {planeta.karaka ? (
          <Badge variant="cosmic" title={planeta.karaka.tema}>
            🎭 {planeta.karaka.nome}
          </Badge>
        ) : null}
      </div>
      {noSigno || jeitoDaForca ? (
        <p className="-mt-1 text-xs leading-5 text-muted-foreground">
          {noSigno ? `${noSigno.emoji} No signo: ${noSigno.frase}.` : ''}
          {jeitoDaForca
            ? ` ${jeitoDaForca.emoji} ${maiuscula(jeitoDaForca.frase)}.`
            : ''}
        </p>
      ) : null}
    </li>
  );
}

function Posicoes({ painel }: { painel: PainelVedicoJson }) {
  const lagna = painel.lagna;
  const infoDoLagna = lagna ? SIGNOS_INFO[lagna.indiceDoSigno] : null;
  return (
    <div className="space-y-4">
      <ComoLer>
        <p>
          Cada cartão é um astro (graha) no momento do seu nascimento: o{' '}
          <strong>signo</strong> diz o estilo dele, a{' '}
          <strong>estrela-guia</strong> (nakshatra) é uma das 27 &quot;mansões
          da Lua&quot;, um recorte mais fino do signo, e a <strong>casa</strong>{' '}
          diz em que área da vida ele atua.
        </p>
        <p>
          Os selos resumem a força do astro: 🌟 exaltado e 👑 em casa = forte e
          confortável; 😕 e 🥀 = pede mais esforço, um ponto de aprendizado. ℞
          retrógrado quer dizer que o tema pede revisão e olhar para dentro. 🎭
          é o papel que o astro assume na sua vida (veja a aba Karakas).
        </p>
      </ComoLer>
      {lagna ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-primary/40 bg-golden-light/40 p-4 sm:flex-row sm:items-center sm:gap-4">
          <SeloDoSigno signo={lagna.signo} tamanho="h-16 w-16" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              🌅 Seu ascendente (Lagna)
            </p>
            <p className="font-display text-xl font-semibold text-foreground">
              {lagna.signo}{' '}
              <span className="text-sm font-normal tabular-nums text-muted-foreground">
                {lagna.grau}
              </span>
            </p>
            {infoDoLagna ? (
              <p className="text-sm leading-6 text-muted-foreground">
                O jeito como você chega ao mundo: {infoDoLagna.qualidades}.
                Estrela-guia {lagna.nakshatra}.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      <ul className="grid gap-3 sm:grid-cols-2">
        {painel.planetas.map((p) => (
          <CartaoDoAstro key={p.graha} planeta={p} />
        ))}
      </ul>
      <details className="rounded-xl border border-border bg-background px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          📊 Ver tabela técnica (graus, velocidade e planetas externos)
        </summary>
        <div className="mt-3 space-y-2">
          <Table
            scrollLabel="Posições védicas completas (rolável)"
            caption="Grau com segundos, nakshatra, casa, velocidade, dignidade e karaka de cada graha"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Graha</TableHead>
                <TableHead>Signo e grau</TableHead>
                <TableHead>Nakshatra</TableHead>
                <TableHead className="text-right">Casa</TableHead>
                <TableHead className="text-right">Velocidade</TableHead>
                <TableHead>No signo</TableHead>
                <TableHead>Karaka</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {painel.lagna ? (
                <TableRow>
                  <TableCell className="font-medium">Lagna</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {painel.lagna.signo} {painel.lagna.grau}
                  </TableCell>
                  <TableCell>
                    {painel.lagna.nakshatra} ({painel.lagna.pada})
                  </TableCell>
                  <TableCell className="text-right tabular-nums">1</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    —
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    regente {painel.lagna.regente.split(' (')[0]}
                  </TableCell>
                  <TableCell className="text-muted-foreground">—</TableCell>
                </TableRow>
              ) : null}
              {painel.planetas.map((p) => (
                <TableRow key={p.graha}>
                  <TableCell className="whitespace-nowrap font-medium">
                    {p.nome}
                    {p.retrogrado ? (
                      <span
                        className="ml-1.5 text-xs font-semibold text-warning"
                        title="Retrógrado"
                      >
                        ℞<span className="sr-only"> retrógrado</span>
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {p.signo} {p.grau}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {p.nakshatra} ({p.pada})
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.casa ?? '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {velocidade(p.velocidade)}
                  </TableCell>
                  <TableCell>
                    {p.noSigno ? (
                      <span className="flex flex-col items-start gap-0.5">
                        <Badge
                          variant={VARIANTE_DA_DIGNIDADE[p.noSigno.codigo]}
                        >
                          {p.noSigno.sigla} · {p.noSigno.nome}
                        </Badge>
                        {p.dignidade &&
                        ['exaltado', 'moolatrikona', 'debilitado'].includes(
                          p.dignidade.codigo
                        ) ? (
                          <span className="text-xs text-muted-foreground">
                            {p.dignidade.nome}
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        nodo lunar
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {p.karaka ? (
                      <span title={p.karaka.tema}>
                        <span className="font-semibold">{p.karaka.sigla}</span>{' '}
                        <span className="text-xs text-muted-foreground">
                          {p.karaka.nome}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {painel.externos.map((p) => (
                <TableRow key={p.planeta} className="text-muted-foreground">
                  <TableCell className="whitespace-nowrap">
                    {p.nome}
                    {p.retrogrado ? (
                      <span className="ml-1.5 text-xs" title="Retrógrado">
                        ℞<span className="sr-only"> retrógrado</span>
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {p.signo} {p.grau}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {p.nakshatra} ({p.pada})
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.casa ?? '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {velocidade(p.velocidade)}
                  </TableCell>
                  <TableCell className="text-xs">externo</TableCell>
                  <TableCell>—</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-xs leading-5 text-muted-foreground">
            Rahu e Ketu pelo nodo lunar verdadeiro. Dignidade pela ordem
            clássica: exaltação, queda, moolatrikona, signo próprio e, nos
            demais casos, a relação (natural + temporária) com o regente do
            signo. Urano, Netuno e Plutão aparecem só como referência.
          </p>
        </div>
      </details>
    </div>
  );
}

function CartaDoVarga({
  varga,
}: {
  varga: PainelVedicoJson['vargas'][number];
}) {
  const porSigno = new Map<number, string[]>();
  if (varga.lagna) porSigno.set(varga.lagna.indiceDoSigno, ['Asc']);
  for (const p of varga.planetas) {
    const lista = porSigno.get(p.indiceDoSigno) ?? [];
    lista.push(SIGLA_DO_GRAHA[p.ponto] ?? p.ponto);
    porSigno.set(p.indiceDoSigno, lista);
  }
  return (
    <div
      role="group"
      aria-label={`Carta ${varga.codigo} ${varga.nome}, no estilo do sul da Índia`}
      className="mx-auto grid aspect-square w-full max-w-md grid-cols-4 grid-rows-4 overflow-hidden rounded-xl border border-border bg-background text-xs"
    >
      <div className="col-span-2 col-start-2 row-span-2 row-start-2 flex flex-col items-center justify-center gap-1 border border-border/60 bg-cosmic-light/40 p-2 text-center">
        <span className="font-display text-xl font-semibold text-foreground">
          {varga.codigo}
        </span>
        <span className="text-sm font-medium text-foreground">
          {varga.nome}
        </span>
        <span className="text-[0.7rem] leading-4 text-muted-foreground">
          {varga.tema}
        </span>
      </div>
      {ORDEM_DO_SUL.map((signo) => {
        const pontos = porSigno.get(signo) ?? [];
        const ehLagna = varga.lagna?.indiceDoSigno === signo;
        return (
          <div
            key={signo}
            aria-label={`${NOME_DO_SIGNO[signo]}: ${pontos.length ? pontos.join(', ') : 'vazio'}`}
            className={cn(
              'flex min-w-0 flex-col justify-between border border-border/60 p-1.5',
              ehLagna && 'bg-golden-light/60'
            )}
          >
            <span className="flex items-start justify-between gap-1">
              <span className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">
                {SIGLA_DO_SIGNO[signo]}
              </span>
              <SeloDoSigno
                signo={NOME_DO_SIGNO[signo]}
                tamanho="h-5 w-5 opacity-70 sm:h-7 sm:w-7"
              />
            </span>
            <span className="flex flex-wrap gap-x-1 font-medium leading-4 text-foreground">
              {pontos.map((sigla) => (
                <span
                  key={sigla}
                  className={sigla === 'Asc' ? 'text-golden' : undefined}
                >
                  {sigla}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Vargas({ painel }: { painel: PainelVedicoJson }) {
  const [codigo, setCodigo] = React.useState('D1');
  const varga =
    painel.vargas.find((v) => v.codigo === codigo) ?? painel.vargas[0];
  const vargottamas = varga.planetas.filter(
    (p) => p.vargottama && varga.codigo !== 'D1'
  );
  const nomeDe = new Map<string, string>(
    painel.planetas.map((p) => [p.graha, p.nome])
  );
  return (
    <div className="space-y-4">
      <ComoLer>
        <p>
          Os vargas são &quot;mapas de lupa&quot;: cada um divide os signos em
          partes menores para olhar um tema da vida de perto. O D1 é o mapa de
          base; o D9 (Navamsa) mostra parcerias e a força interior; o D10, a
          carreira. Escolha um código abaixo e veja o tema no centro da carta.
        </p>
        <p>
          A carta segue o estilo do sul da Índia: os signos ficam sempre no
          mesmo lugar (Peixes no canto de cima, à esquerda, seguindo no sentido
          do relógio). &quot;Asc&quot; marca o ascendente daquele varga, em
          dourado. Vargottama é o astro que cai no mesmo signo no D1 e no varga:
          sinal de firmeza naquele tema.
        </p>
      </ComoLer>
      <div
        role="radiogroup"
        aria-label="Escolha o mapa divisional"
        className="flex flex-wrap gap-1.5"
      >
        {painel.vargas.map((v) => (
          <button
            key={v.codigo}
            type="button"
            role="radio"
            aria-checked={v.codigo === varga.codigo}
            title={`${v.nome}: ${v.tema}`}
            onClick={() => setCodigo(v.codigo)}
            className={cn(
              'min-h-9 min-w-12 rounded-lg border px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              v.codigo === varga.codigo
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-foreground hover:bg-secondary'
            )}
          >
            {v.codigo}
          </button>
        ))}
      </div>
      <CartaDoVarga varga={varga} />
      <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
        {varga.planetas.map((p) => (
          <li
            key={p.ponto}
            className="flex items-center justify-between gap-2 rounded-lg px-1 py-0.5"
          >
            <span className="flex items-center gap-2">
              <ArteDoPlaneta graha={p.ponto} className="h-7 w-7" />
              {(nomeDe.get(p.ponto) ?? p.ponto).split(' (')[0]}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <SeloDoSigno signo={p.nomeDoSigno} tamanho="h-6 w-6" />
              {p.nomeDoSigno}
              {p.casa ? ` · casa ${p.casa}` : ''}
            </span>
          </li>
        ))}
      </ul>
      {vargottamas.length ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Vargottama (mesmo signo do D1):{' '}
          {vargottamas.map((p) => nomeDe.get(p.ponto) ?? p.ponto).join(', ')}.
        </p>
      ) : null}
    </div>
  );
}

function Karakas({ painel }: { painel: PainelVedicoJson }) {
  return (
    <div className="space-y-3">
      <ComoLer>
        <p>
          Pelo método de Jaimini, os sete astros clássicos recebem papéis na sua
          vida conforme o grau que ocupam dentro do signo: o de grau mais alto é
          o Atmakaraka (a alma, o propósito) e o de grau mais baixo, o
          Darakaraka (o cônjuge e as parcerias). É uma forma de ver quem
          &quot;representa&quot; cada pessoa e tema no seu mapa.
        </p>
      </ComoLer>
      <ol className="space-y-2">
        {painel.karakas.map((k) => (
          <li
            key={k.sigla}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm"
          >
            <span className="relative shrink-0">
              <ArteDoPlaneta graha={k.graha} />
              <span className="absolute -bottom-1 -right-1 rounded-md bg-cosmic px-1 text-[0.65rem] font-bold leading-4 text-white">
                {k.sigla}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block font-medium text-foreground">
                {JEITO_DO_GRAHA[k.graha]?.emoji} {k.karaka}{' '}
                <span className="font-normal text-muted-foreground">
                  · {k.nome.split(' (')[0]}
                </span>
              </span>
              <span className="block text-sm text-muted-foreground">
                {k.tema}
              </span>
            </span>
          </li>
        ))}
        <li className="text-xs leading-5 text-muted-foreground">
          Chara Karakas de Jaimini (7 grahas, do maior para o menor grau dentro
          do signo).
        </li>
      </ol>
    </div>
  );
}

interface NoDoDasha extends IntervaloDoDasha {
  chave: string;
}

function LinhaDoDasha({
  periodo,
  nivel,
  nomes,
  agora,
}: {
  periodo: NoDoDasha;
  nivel: number;
  nomes: Map<string, string>;
  agora: number;
}) {
  const vigente =
    agora >= periodo.inicio.getTime() && agora < periodo.fim.getTime();
  const [aberto, setAberto] = React.useState(vigente && nivel < 2);
  const podeAbrir = nivel < NIVEIS_DO_DASHA.length - 1;
  const filhos = React.useMemo(
    () =>
      aberto && podeAbrir
        ? subperiodos(periodo).map((p, i) => ({
            ...p,
            chave: `${periodo.chave}.${i}`,
          }))
        : [],
    [aberto, podeAbrir, periodo]
  );
  const nome = (nomes.get(periodo.graha) ?? periodo.graha).split(' (')[0];
  return (
    <li>
      <button
        type="button"
        disabled={!podeAbrir}
        aria-expanded={podeAbrir ? aberto : undefined}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:bg-transparent',
          vigente && 'bg-golden-light/50 font-medium'
        )}
        style={{ paddingLeft: `${0.5 + nivel * 1}rem` }}
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
            aberto && 'rotate-90',
            !podeAbrir && 'invisible'
          )}
        />
        <span className="min-w-0 flex-1">
          <span aria-hidden="true">
            {JEITO_DO_GRAHA[periodo.graha]?.emoji}{' '}
          </span>
          {nome}
          <span className="sr-only">, {NIVEIS_DO_DASHA[nivel]}</span>
          {vigente ? (
            <Badge variant="golden" className="ml-2">
              agora
            </Badge>
          ) : null}
        </span>
        <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
          {dataBr(periodo.inicio)} a {dataBr(periodo.fim)}
        </span>
      </button>
      {filhos.length ? (
        <ul>
          {filhos.map((f) => (
            <LinhaDoDasha
              key={f.chave}
              periodo={f}
              nivel={nivel + 1}
              nomes={nomes}
              agora={agora}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Dasha({ painel }: { painel: PainelVedicoJson }) {
  const [agora] = React.useState(() => Date.now());
  const nomes = React.useMemo(
    () =>
      new Map<string, string>(painel.planetas.map((p) => [p.graha, p.nome])),
    [painel.planetas]
  );
  const raiz = React.useMemo<NoDoDasha[]>(
    () =>
      (painel.dasha?.mahadashas ?? []).map((md, i) => ({
        graha: md.graha,
        inicio: new Date(md.inicio),
        fim: new Date(md.fim),
        chave: String(i),
      })),
    [painel.dasha]
  );
  const atual = raiz.find(
    (p) => agora >= p.inicio.getTime() && agora < p.fim.getTime()
  );
  const subAtual = atual
    ? subperiodos(atual).find(
        (p) => agora >= p.inicio.getTime() && agora < p.fim.getTime()
      )
    : undefined;
  if (!painel.dasha) {
    return (
      <p className="text-sm leading-6 text-muted-foreground">
        Sem a hora de nascimento, a linha do tempo do Vimshottari não é
        determinável.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <ComoLer>
        <p>
          O Vimshottari divide a vida em grandes fases de 6 a 20 anos, cada uma
          regida por um astro (Mahadasha). Cada fase tem subfases (Antardasha),
          e assim por diante, até períodos de poucos dias. A fase marcada com
          &quot;agora&quot; é a que você vive hoje: os temas do astro dela ficam
          em primeiro plano.
        </p>
        <p>
          Toque num período para abrir o nível seguinte:{' '}
          {NIVEIS_DO_DASHA.join(', ')}. O ciclo começa pela Lua do seu
          nascimento e usa o ano de 365,25 dias.
        </p>
      </ComoLer>
      {atual ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-primary/40 bg-golden-light/40 p-4 sm:flex-row sm:items-center sm:gap-4">
          <ArteDoPlaneta graha={atual.graha} className="h-16 w-16" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              ⏳ A fase que você vive agora
            </p>
            <p className="font-display text-xl font-semibold text-foreground">
              {JEITO_DO_GRAHA[atual.graha]?.emoji}{' '}
              {(nomes.get(atual.graha) ?? atual.graha).split(' (')[0]}{' '}
              <span className="text-sm font-normal tabular-nums text-muted-foreground">
                {dataBr(atual.inicio)} a {dataBr(atual.fim)}
              </span>
            </p>
            <p className="text-sm leading-6 text-muted-foreground">
              {maiuscula(TEMA_DO_DASHA[atual.graha as Graha])}.
              {subAtual
                ? ` Dentro dela, até ${dataBr(subAtual.fim)}, a subfase de ${(nomes.get(subAtual.graha) ?? subAtual.graha).split(' (')[0]} ${JEITO_DO_GRAHA[subAtual.graha]?.emoji ?? ''} colore o momento com ${JEITO_DO_GRAHA[subAtual.graha]?.palavra.toLowerCase() ?? 'os seus temas'}.`
                : ''}
            </p>
          </div>
        </div>
      ) : null}
      <ul className="max-h-[28rem] overflow-y-auto rounded-xl border border-border bg-card p-1">
        {raiz.map((md) => (
          <LinhaDoDasha
            key={md.chave}
            periodo={md}
            nivel={0}
            nomes={nomes}
            agora={agora}
          />
        ))}
      </ul>
    </div>
  );
}

export function PainelVedico({ painel }: { painel: PainelVedicoJson }) {
  return (
    <section aria-label="Painel védico completo" className="space-y-3">
      <Tabs defaultValue="posicoes">
        <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="posicoes">Posições</TabsTrigger>
          <TabsTrigger value="vargas">Vargas (16)</TabsTrigger>
          <TabsTrigger value="karakas">Karakas</TabsTrigger>
          <TabsTrigger value="dasha">Dasha</TabsTrigger>
        </TabsList>
        <TabsContent value="posicoes" className="pt-3">
          <Posicoes painel={painel} />
        </TabsContent>
        <TabsContent value="vargas" className="pt-3">
          <Vargas painel={painel} />
        </TabsContent>
        <TabsContent value="karakas" className="pt-3">
          <Karakas painel={painel} />
        </TabsContent>
        <TabsContent value="dasha" className="pt-3">
          <Dasha painel={painel} />
        </TabsContent>
      </Tabs>
      <ul className="space-y-1 text-xs leading-5 text-muted-foreground">
        {painel.limites.map((texto) => (
          <li key={texto}>{texto}</li>
        ))}
      </ul>
    </section>
  );
}
