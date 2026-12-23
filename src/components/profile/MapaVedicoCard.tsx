'use client';

import * as React from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import type { PainelVedicoJson } from '@/lib/astrology/painel-vedico';
import type { MapaNatalJson } from '@/lib/astrology/serializacao';
import { ouvirMapaAtualizado } from '@/lib/astrology/evento-do-mapa';
import { cn } from '@/lib/utils';
import { Astrolabio } from './Astrolabio';
import estilo from './LeituraPremium.module.css';
import { PainelVedico } from './PainelVedico';
import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';

/**
 * Leitura do motor da Lyra (tarefa 55), em três abas, uma por tipo de mapa:
 * o védico tradicional, o Lyra DM Samādhi e o Quântico. O que não é
 * calculável aparece como indisponível, nunca inventado.
 */
type TipoDaLeitura = 'vedico' | 'samadhi' | 'quantum';

/** Os três planos do Samádhi, cada um no seu cartão (tarefa 363). */
const PLANOS_DO_SAMADHI = [
  { chave: 'terrestre', nome: 'Plano Terrestre', icone: '🌍' },
  { chave: 'sutil', nome: 'Plano Sutil', icone: '🌙' },
  { chave: 'celestial', nome: 'Plano Celestial', icone: '✨' },
] as const;

/** Emoji do medalhão no cabeçalho de cada mapa (tarefa 363). */
const ICONE_DA_LEITURA: Record<TipoDaLeitura, string> = {
  vedico: '🪐',
  samadhi: '🪷',
  quantum: '⚛️',
};

function LeituraDaLyraPainel({
  leitura,
  abaInicial = 'vedico',
  so,
}: {
  leitura: LeituraDaLyra;
  abaInicial?: TipoDaLeitura;
  /** Na página própria de um mapa (tarefa 309), só a leitura dele. */
  so?: TipoDaLeitura;
}) {
  const ref = React.useRef<HTMLElement>(null);
  // Aberto pelo menu "Mapas" no Samādhi ou no Quântico: leva a pessoa direto
  // à leitura escolhida.
  React.useEffect(() => {
    if (abaInicial !== 'vedico') {
      ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }, [abaInicial]);
  const definicao = (tipo: string) =>
    leitura.tipos.find((t) => t.tipo === tipo);
  return (
    <section
      ref={ref}
      aria-labelledby="leitura-da-lyra"
      className={cn(
        'scroll-mt-4 space-y-3 rounded-xl border border-border bg-background p-4',
        estilo.leitura
      )}
    >
      <h3
        id="leitura-da-lyra"
        className={cn(
          'font-display text-base font-semibold text-foreground',
          estilo.leituraTitulo
        )}
      >
        <span aria-hidden="true">🔭</span>
        Leitura da Lyra
      </h3>
      <ul
        className={cn(
          'space-y-1.5 text-sm leading-6 text-foreground',
          estilo.percepcoes
        )}
      >
        {leitura.percepcoes.map((p) => (
          <li key={p} className="flex gap-2">
            <span aria-hidden="true" className={estilo.estrela}>
              ✦
            </span>
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <Tabs defaultValue={so ?? abaInicial}>
        <TabsList
          className={cn('grid h-auto w-full grid-cols-3', so && 'hidden')}
        >
          <TabsTrigger value="vedico" className="whitespace-normal">
            Védico
          </TabsTrigger>
          <TabsTrigger value="samadhi" className="whitespace-normal">
            Lyra DM Samādhi
          </TabsTrigger>
          <TabsTrigger value="quantum" className="whitespace-normal">
            Quântico
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="vedico"
          className="space-y-3 text-sm leading-6 text-foreground/90"
        >
          <p className="text-xs text-muted-foreground">
            {definicao('vedico')?.definicao}
          </p>
          <p>{leitura.vedico.lagna}</p>
          <p>{leitura.vedico.lua}</p>
          <p>{leitura.vedico.sol}</p>
          {leitura.vedico.dasha ? <p>{leitura.vedico.dasha}</p> : null}
          <p>{leitura.vedico.dosha.texto}</p>
          <details className="rounded-lg border border-border p-3">
            <summary className="cursor-pointer font-medium text-foreground">
              Os nove grahas no seu mapa
            </summary>
            <ul className="mt-2 space-y-2">
              {leitura.vedico.planetas.map((p) => (
                <li key={p.graha}>{p.texto}</li>
              ))}
            </ul>
          </details>
        </TabsContent>
        <TabsContent
          value="samadhi"
          className="space-y-3 text-sm leading-6 text-foreground/90"
        >
          <p className="text-xs text-muted-foreground">
            {definicao('samadhi')?.definicao}
          </p>
          <ul className={estilo.planos}>
            {PLANOS_DO_SAMADHI.map((plano) => (
              <li key={plano.chave} className={estilo.plano}>
                <h4 className={estilo.planoTitulo}>
                  <span className={estilo.planoIcone} aria-hidden="true">
                    {plano.icone}
                  </span>
                  {plano.nome}
                </h4>
                <p>{leitura.samadhi[plano.chave]}</p>
              </li>
            ))}
          </ul>
          <p className={estilo.sintese}>
            <span aria-hidden="true">🔮</span>
            <span>
              <strong className="font-semibold">Síntese:</strong>{' '}
              {leitura.samadhi.sintese}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Pela percepção (a Lyra não calcula nem inventa):{' '}
            {leitura.samadhi.indisponivel.join('; ')}.
          </p>
        </TabsContent>
        <TabsContent
          value="quantum"
          className="space-y-3 text-sm leading-6 text-foreground/90"
        >
          <p className="text-xs text-muted-foreground">
            {definicao('quantum')?.definicao}
          </p>
          <p>{leitura.quantum.texto}</p>
          <p className="text-xs text-muted-foreground">
            No chat, peça &quot;score de ação com energia 6, pressão 4 e tempo
            20&quot;.
          </p>
        </TabsContent>
      </Tabs>
    </section>
  );
}

interface RespostaDoMapa {
  mapa: MapaNatalJson | null;
  painel: PainelVedicoJson | null;
  leitura: LeituraDaLyra | null;
  faltando: Array<'data' | 'hora' | 'local'>;
  localDeNascimento: string | null;
}

const VAZIO: RespostaDoMapa | null = null;

const ROTULO_DO_QUE_FALTA = {
  data: 'a data de nascimento',
  hora: 'a hora de nascimento',
  local: 'a cidade de nascimento (escolhida na lista)',
} as const;

function dataBr(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

function avisarFalha(falha: unknown) {
  console.error('Falha ao carregar o mapa natal:', falha);
}

/**
 * Mapa natal védico (tarefa 41): Lagna, Lua natal, Vimshottari vigente, a
 * roda e o painel védico completo (tarefa 243), calculados no servidor a
 * partir da data, hora e cidade de nascimento.
 */
const TITULO_DA_LEITURA: Record<TipoDaLeitura, string> = {
  vedico: 'Meu mapa védico',
  samadhi: 'Meu mapa Lyra DM Samādhi',
  quantum: 'Meu mapa Quântico',
};

export function MapaVedicoCard({
  pontoInicial = null,
  sincronizarUrl = false,
  leituraInicial = 'vedico',
  so,
}: {
  /**
   * Página própria do mapa (tarefa 309): só esta leitura, sem as outras
   * abas. No Samādhi e no Quântico, sem o astrolábio védico.
   */
  so?: TipoDaLeitura;
  /** Leitura aberta primeiro (menu "Mapas": Samādhi ou Quântico). */
  leituraInicial?: TipoDaLeitura;
  /** No Painel, o planeta escolhido vai para `?ponto=` (tarefa 181). */
  sincronizarUrl?: boolean;
  /** Planeta já escolhido no Astrolábio (volta do chat, tarefa 187). */
  pontoInicial?: string | null;
} = {}) {
  const [versao, setVersao] = React.useState(0);
  React.useEffect(() => ouvirMapaAtualizado(() => setVersao((v) => v + 1)), []);
  const ler = React.useCallback(async () => {
    const resposta = await fetch('/api/astrologia/mapa', {
      credentials: 'include',
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return (await resposta.json()) as RespostaDoMapa;
  }, []);
  const { data, loading } = useKeyedResource(
    `mapa-natal:${versao}`,
    ler,
    avisarFalha,
    VAZIO
  );

  return (
    <Card className={cn('min-w-0', estilo.cartao)}>
      <CardHeader className={cn('max-sm:px-4', estilo.cabecalho)}>
        <span className={estilo.medalhao} aria-hidden="true">
          {ICONE_DA_LEITURA[so ?? 'vedico']}
        </span>
        <div className="min-w-0 space-y-1">
          <CardTitle className={estilo.titulo}>
            {TITULO_DA_LEITURA[so ?? 'vedico']}
          </CardTitle>
          <CardDescription>
            {so && so !== 'vedico'
              ? 'A leitura completa, calculada com o seu mapa natal.'
              : 'Zodíaco sideral (ayanamsha Lahiri), casas por signo inteiro e Vimshottari Dasha.'}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 max-sm:px-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : !data ? (
          <p className="text-sm text-destructive">
            Não foi possível calcular o mapa agora.
          </p>
        ) : !data.mapa ? (
          <p className="text-sm leading-6 text-muted-foreground">
            Para calcular o seu mapa, complete no perfil:{' '}
            {data.faltando
              .filter((item) => item !== 'hora')
              .map((item) => ROTULO_DO_QUE_FALTA[item])
              .join(' e ')}
            .
          </p>
        ) : so && so !== 'vedico' ? (
          data.leitura ? (
            <LeituraDaLyraPainel leitura={data.leitura} so={so} />
          ) : null
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-background p-3">
                <dt className="text-xs text-muted-foreground">
                  Ascendente (Lagna)
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-foreground">
                  {data.mapa.lagna
                    ? data.mapa.precisaoDaHora === 'estimada'
                      ? data.mapa.lagna.signo
                      : `${data.mapa.lagna.signo} ${data.mapa.lagna.grau}`
                    : data.mapa.limiteDoLagna === 'latitude-polar'
                      ? 'Indisponível além do Círculo Polar'
                      : 'Sem hora de nascimento'}
                </dd>
                {data.mapa.lagna ? (
                  <dd className="text-xs text-muted-foreground">
                    {data.mapa.precisaoDaHora === 'estimada'
                      ? 'Estimado pelo horário que você escolheu'
                      : `${data.mapa.lagna.rashi} · regente ${data.mapa.lagna.regente}`}
                  </dd>
                ) : null}
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <dt className="text-xs text-muted-foreground">Lua natal</dt>
                <dd className="mt-1 font-display text-lg font-semibold text-foreground">
                  {data.mapa.possibilidades
                    ? data.mapa.possibilidades.signosDaLua.join(' ou ')
                    : data.mapa.lua.signo}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  {data.mapa.possibilidades
                    ? data.mapa.possibilidades.nakshatrasDaLua.join(' ou ')
                    : `${data.mapa.lua.nakshatra}, pada ${data.mapa.lua.pada}`}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <dt className="text-xs text-muted-foreground">Dasha atual</dt>
                <dd className="mt-1 font-display text-lg font-semibold text-foreground">
                  {data.mapa.dasha
                    ? `${data.mapa.dasha.mahadasha.nome.split(' (')[0]} / ${data.mapa.dasha.antardasha.nome.split(' (')[0]}`
                    : data.mapa.possibilidades?.mahadashas.length
                      ? data.mapa.possibilidades.mahadashas
                          .map((nome) => nome.split(' (')[0])
                          .join(' ou ')
                      : '—'}
                </dd>
                {data.mapa.dasha ? (
                  <dd className="text-xs text-muted-foreground">
                    {data.mapa.precisaoDaHora === 'estimada'
                      ? 'Datas aproximadas: a hora é estimada'
                      : `Antardasha até ${dataBr(data.mapa.dasha.antardasha.fim)}`}
                  </dd>
                ) : data.mapa.possibilidades?.mahadashas.length ? (
                  <dd className="text-xs text-muted-foreground">
                    Depende da hora de nascimento
                  </dd>
                ) : null}
              </div>
            </dl>

            {data.leitura?.avisoDaHora ? (
              <p className="rounded-md border border-warning/30 bg-warning-light px-3 py-2 text-xs leading-5 text-warning">
                {data.leitura.avisoDaHora}
              </p>
            ) : null}

            <Astrolabio
              mapa={data.mapa}
              leituras={data.leitura?.vedico.planetas ?? []}
              pontoInicial={pontoInicial}
              sincronizarUrl={sincronizarUrl}
            />

            {data.painel ? <PainelVedico painel={data.painel} /> : null}
            {data.localDeNascimento ? (
              <p className="text-xs text-muted-foreground">
                Nascimento em {data.localDeNascimento}.
              </p>
            ) : null}

            {data.leitura ? (
              <LeituraDaLyraPainel
                leitura={data.leitura}
                abaInicial={leituraInicial}
                so={so}
              />
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
