'use client';

import { type FormEvent, useEffect, useId, useState } from 'react';
import Image from 'next/image';
import { Bell, Loader2, Sparkles } from 'lucide-react';

import esfera from '@/assets/celestial/esfera-quantum-transparente.png';

import { SplashScreen } from '@/components/SplashScreen';
import { AppShell } from '@/components/layout/AppShell';
import { PageIntro } from '@/components/layout/PageIntro';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import type {
  HistoriaDoFuturo,
  HistoriasDaPessoa,
} from '@/lib/futuros/servico';
import {
  HORIZONTES,
  type Horizonte,
  LISTA_DE_HORIZONTES,
  type PremissasDoTeatro,
} from '@/lib/futuros/teatro';

const VAZIO: PremissasDoTeatro = {
  duvida: '',
  horizonte: '1m',
  caminhos: [
    { titulo: '', passo: '' },
    { titulo: '', passo: '' },
    { titulo: '', passo: '' },
  ],
};

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

/**
 * Cada caminho ganha um símbolo e um exemplo de preenchimento (tarefa 346),
 * todos para a mesma dúvida de exemplo: "Vale a pena mudar de emprego?".
 */
const CAMINHOS = [
  {
    emoji: '🌱',
    titulo: 'Pedir demissão',
    passo: 'Conversar com meu chefe sexta-feira',
  },
  {
    emoji: '🧭',
    titulo: 'Ficar mais seis meses',
    passo: 'Pedir uma nova função no time',
  },
  {
    emoji: '✨',
    titulo: 'Fazer uma transição',
    passo: 'Começar um curso à noite',
  },
] as const;

const EMOJI_DO_HORIZONTE: Record<Horizonte, string> = {
  '1m': '🌙',
  '3m': '🌱',
  '6m': '🌻',
  '1a': '☀️',
  '3a': '🌌',
};

type Historia = HistoriaDoFuturo & { rotulo: string };
type Estado = Omit<HistoriasDaPessoa, 'historias'> & { historias: Historia[] };

async function pedir(init?: RequestInit) {
  const resposta = await fetch('/api/futuros', {
    credentials: 'include',
    cache: 'no-store',
    ...init,
  });
  const corpo = (await resposta.json().catch(() => null)) as
    (Estado & { criada?: string; error?: string }) | null;
  if (!resposta.ok || !corpo || !('periodos' in corpo))
    throw new Error(
      corpo?.error ?? 'Não foi possível abrir o seu futuro agora.'
    );
  return corpo;
}

/** Primeiro horizonte que ainda aceita história no período de agora. */
function livre(estado: Estado | null): Horizonte {
  return (
    LISTA_DE_HORIZONTES.find((h) => !estado?.periodos[h].historiaId) ?? '1m'
  );
}

/** Uma história guardada: fatos, símbolos e os três ramos. */
function Leitura({ historia }: { historia: Historia }) {
  const { teatro } = historia;
  return (
    <section aria-live="polite" className="grid gap-4">
      <p className="w-fit rounded-md border border-warning/40 bg-warning-light px-3 py-1 text-sm font-semibold text-warning">
        {teatro.aviso} · {HORIZONTES[historia.horizonte].nome} ·{' '}
        {historia.rotulo}
      </p>
      <p className="text-sm text-muted-foreground">
        Sua dúvida: {historia.premissas.duvida}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Fatos do seu mapa (calculados)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {teatro.fatos.map((f) => (
              <p key={f.rotulo}>
                <span className="font-medium">{f.rotulo}:</span> {f.texto}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Símbolos da tradição</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {teatro.simbolos.length ? (
              teatro.simbolos.map((s) => (
                <p key={s.rotulo}>
                  <span className="font-medium">{s.rotulo}:</span> {s.texto}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">
                Sem período calculado, sem símbolo do período.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {teatro.ramos.map((r) => (
          <Card key={r.id}>
            <CardHeader>
              <CardTitle className="text-base">{r.titulo}</CardTitle>
              <CardDescription>
                História hipotética (ficção), não previsão
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              {r.historia.map((cena) => (
                <p key={cena} className="leading-relaxed">
                  {cena}
                </p>
              ))}
              <div>
                <p className="font-medium">Para comparar</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {r.perguntas.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

/**
 * "Meu Futuro", antes Teatro dos Futuros (tarefas 189 e 326): três histórias
 * hipotéticas a partir de caminhos que a própria pessoa escreve. Cada
 * horizonte guarda uma história por período do calendário, para consultar
 * depois; o sino avisa quando o período vira.
 */
function Teatro() {
  const id = useId();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [premissas, setPremissas] = useState<PremissasDoTeatro>(VAZIO);
  const [aberta, setAberta] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    pedir()
      .then((lido) => {
        if (!ativo) return;
        setEstado(lido);
        setPremissas((p) => ({ ...p, horizonte: livre(lido) }));
        setAberta(lido.historias[0]?.id ?? null);
      })
      .catch((falha: unknown) => {
        if (ativo)
          setErro(
            falha instanceof Error
              ? falha.message
              : 'Não foi possível abrir o seu futuro agora.'
          );
      });
    return () => {
      ativo = false;
    };
  }, []);

  const periodo = estado?.periodos[premissas.horizonte] ?? null;
  const bloqueado = Boolean(periodo?.historiaId);
  const historia = estado?.historias.find((item) => item.id === aberta) ?? null;

  function mudarCaminho(i: number, campo: 'titulo' | 'passo', valor: string) {
    setPremissas((p) => ({
      ...p,
      caminhos: p.caminhos.map((c, j) =>
        j === i ? { ...c, [campo]: valor } : c
      ),
    }));
  }

  async function montar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const lido = await pedir({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(premissas),
      });
      setEstado(lido);
      setAberta(lido.criada ?? null);
      setPremissas({ ...VAZIO, horizonte: livre(lido) });
    } catch (falha) {
      setErro(
        falha instanceof Error
          ? falha.message
          : 'Sem conexão com a Lyra. Confira a internet e tente de novo.'
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Card>
        <CardHeader className="relative overflow-hidden bg-[radial-gradient(70%_120%_at_100%_0%,hsl(var(--primary)/0.16),transparent_70%)]">
          <div className="flex items-center gap-4">
            <Image
              src={esfera}
              alt=""
              sizes="72px"
              className="size-16 shrink-0 drop-shadow-[0_0_18px_hsl(var(--primary)/0.55)] sm:size-[72px]"
            />
            <div className="grid min-w-0 gap-1.5">
              <CardTitle>
                <span aria-hidden="true">🔮 </span>Suas premissas
              </CardTitle>
              <CardDescription>
                Escreva uma dúvida e três caminhos. A Lyra conta uma história
                possível para cada um, sem prever nada. ✨
              </CardDescription>
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1">
              <span aria-hidden="true">🗓️</span>
              Uma história por período em cada horizonte
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1">
              <Bell aria-hidden="true" className="size-3.5 text-primary" />O
              sino avisa quando o período vira
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1">
              <span aria-hidden="true">🔒</span>
              Só você vê as suas histórias
            </li>
          </ul>
        </CardHeader>
        <CardContent>
          <form
            // minmax(0, 1fr) e min-w-0: sem eles, o texto ampliado a 200%
            // alarga a coluna e o fieldset (largura mínima = conteúdo).
            className="grid grid-cols-[minmax(0,1fr)] gap-4"
            onSubmit={montar}
          >
            <fieldset className="grid min-w-0 gap-2">
              <legend className="text-sm font-medium">
                <span aria-hidden="true">🧭 </span>Horizonte
              </legend>
              <div className="flex flex-wrap gap-2">
                {LISTA_DE_HORIZONTES.map((h) => {
                  const doH = estado?.periodos[h];
                  return (
                    <label
                      key={h}
                      className="inline-flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border border-border px-3 py-1.5 text-sm transition-colors hover:border-primary/60 has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:shadow-[0_0_18px_-6px_hsl(var(--primary)/0.7)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name={`${id}-horizonte`}
                          checked={premissas.horizonte === h}
                          onChange={() =>
                            setPremissas((p) => ({ ...p, horizonte: h }))
                          }
                          className="accent-primary"
                        />
                        <span aria-hidden="true">{EMOJI_DO_HORIZONTE[h]}</span>
                        {HORIZONTES[h].nome}
                      </span>
                      {doH ? (
                        <span className="text-xs text-muted-foreground">
                          {doH.historiaId
                            ? `Criada · renova em ${DATA.format(new Date(doH.proximoEm))}`
                            : doH.rotulo}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            {bloqueado && periodo ? (
              <p role="status" className="text-sm text-muted-foreground">
                A sua história{' '}
                {HORIZONTES[premissas.horizonte].nome.toLowerCase()} de{' '}
                {periodo.rotulo} já foi criada. A próxima libera em{' '}
                {DATA.format(new Date(periodo.proximoEm))}.
              </p>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-duvida`}>
                <span aria-hidden="true">💭 </span>Sua dúvida
              </Label>
              <Input
                id={`${id}-duvida`}
                aria-describedby={`${id}-duvida-ex`}
                maxLength={200}
                required
                disabled={bloqueado}
                value={premissas.duvida}
                onChange={(e) =>
                  setPremissas((p) => ({ ...p, duvida: e.target.value }))
                }
              />
              <p
                id={`${id}-duvida-ex`}
                className="text-xs text-muted-foreground"
              >
                <span aria-hidden="true">💡 </span>
                Exemplo: Vale a pena mudar de emprego?
              </p>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-3">
              {premissas.caminhos.map((c, i) => (
                <fieldset
                  key={i}
                  disabled={bloqueado}
                  className="grid min-w-0 gap-2 rounded-lg border border-border p-3"
                >
                  <legend className="px-1 text-sm font-medium">
                    <span aria-hidden="true">{CAMINHOS[i].emoji}</span> Caminho{' '}
                    {i + 1}
                  </legend>
                  <Label htmlFor={`${id}-t${i}`}>Nome do caminho</Label>
                  <Input
                    id={`${id}-t${i}`}
                    aria-describedby={`${id}-ex${i}`}
                    maxLength={60}
                    required
                    value={c.titulo}
                    onChange={(e) => mudarCaminho(i, 'titulo', e.target.value)}
                  />
                  <Label htmlFor={`${id}-p${i}`}>Primeiro passo</Label>
                  <Input
                    id={`${id}-p${i}`}
                    aria-describedby={`${id}-ex${i}`}
                    maxLength={200}
                    required
                    value={c.passo}
                    onChange={(e) => mudarCaminho(i, 'passo', e.target.value)}
                  />
                  <p
                    id={`${id}-ex${i}`}
                    className="rounded-md border border-dashed border-primary/35 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
                  >
                    <span aria-hidden="true">💡 </span>
                    Exemplo para a dúvida &quot;Vale a pena mudar de
                    emprego?&quot;: nome{' '}
                    <span className="font-medium text-foreground">
                      {CAMINHOS[i].titulo}
                    </span>
                    , primeiro passo{' '}
                    <span className="font-medium text-foreground">
                      {CAMINHOS[i].passo}
                    </span>
                    .
                  </p>
                </fieldset>
              ))}
            </div>
            {erro ? (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            ) : null}
            <div>
              <Button
                type="submit"
                disabled={enviando || bloqueado || !estado}
                className="h-auto min-h-11 max-w-full gap-2 whitespace-normal px-5 shadow-[0_10px_28px_-12px_hsl(var(--primary)/0.7)]"
              >
                {enviando ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Sparkles aria-hidden="true" className="size-4" />
                )}
                Montar e guardar as três histórias
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {estado?.historias.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Suas histórias guardadas
            </CardTitle>
            <CardDescription>
              Só você vê. Escolha uma para ler de novo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {estado.historias.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.id === aberta}
                    onClick={() => setAberta(item.id)}
                    className="grid min-h-11 w-full gap-0.5 rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:border-primary/60 aria-pressed:border-primary aria-pressed:bg-primary/10"
                  >
                    <span className="font-medium">
                      {HORIZONTES[item.horizonte].nome} · {item.rotulo}
                    </span>
                    <span className="line-clamp-1 text-muted-foreground">
                      {item.premissas.duvida}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {historia ? <Leitura historia={historia} /> : null}
    </div>
  );
}

export default function FuturosPage() {
  const { session } = useAuth();
  if (session === undefined) return <SplashScreen />;
  if (!session) return null;
  return (
    <AppShell>
      <PageIntro
        title="Meu Futuro"
        description="Três histórias hipotéticas a partir de caminhos que você escreve. Para refletir e comparar, nunca para prever."
      />
      <PlanFeatureGate features={['vedic_insights']}>
        <Teatro />
      </PlanFeatureGate>
    </AppShell>
  );
}
