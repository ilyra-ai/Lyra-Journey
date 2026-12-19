'use client';

import * as React from 'react';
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
import { cn } from '@/lib/utils';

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

function Posicoes({ painel }: { painel: PainelVedicoJson }) {
  return (
    <div className="space-y-3">
      <ComoLer>
        <p>
          Cada linha é um astro (graha) no momento do seu nascimento. O{' '}
          <strong>signo e grau</strong> dizem onde ele estava no céu; o{' '}
          <strong>nakshatra</strong> é uma das 27 &quot;mansões da Lua&quot;, um
          recorte mais fino do signo; a <strong>casa</strong> diz em que área da
          vida ele atua (1 = você, 7 = parcerias, 10 = carreira...).
        </p>
        <p>
          A <strong>velocidade</strong> mostra quanto o astro andava por dia;
          negativa, com ℞, quer dizer retrógrado: o tema dele pede revisão e
          olhar para dentro. A <strong>dignidade</strong> diz o quanto o astro
          está à vontade no signo: exaltado e signo próprio = forte e
          confortável; debilitado = precisa de mais esforço para render.
        </p>
        <p>
          O <strong>karaka</strong> é o papel que o astro assume na sua vida
          (por exemplo, AK, Atmakaraka, fala da alma). Urano, Netuno e Plutão
          aparecem só como referência: a astrologia védica clássica não os usa.
        </p>
      </ComoLer>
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
            <TableHead>Dignidade</TableHead>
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
                {p.dignidade ? (
                  <span className="flex flex-col items-start gap-0.5">
                    <Badge variant={VARIANTE_DA_DIGNIDADE[p.dignidade.codigo]}>
                      {p.dignidade.nome}
                    </Badge>
                    {p.relacaoComRegente &&
                    p.relacaoComRegente !== p.dignidade.nome ? (
                      <span className="text-xs text-muted-foreground">
                        regente: {p.relacaoComRegente.toLowerCase()}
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
        Rahu e Ketu pelo nodo lunar verdadeiro. Dignidade pela ordem clássica:
        exaltação, queda, moolatrikona, signo próprio e, nos demais casos, a
        relação (natural + temporária) com o regente do signo.
      </p>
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
            <span className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">
              {SIGLA_DO_SIGNO[signo]}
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
          <li key={p.ponto} className="flex justify-between gap-2">
            <span>{nomeDe.get(p.ponto) ?? p.ponto}</span>
            <span className="text-muted-foreground">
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
            className="flex items-start gap-3 rounded-lg border border-border bg-background p-3"
          >
            <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-md bg-cosmic-light font-semibold text-cosmic">
              {k.sigla}
            </span>
            <span className="min-w-0">
              <span className="block font-medium text-foreground">
                {k.karaka} · {k.nome}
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
    () => new Map(painel.planetas.map((p) => [p.graha, p.nome])),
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
      <ul className="max-h-[28rem] overflow-y-auto rounded-lg border border-border bg-background p-1">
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
