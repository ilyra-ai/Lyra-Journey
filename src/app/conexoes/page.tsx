'use client';

import { type FormEvent, useCallback, useEffect, useId, useState } from 'react';
import { HeartHandshake, Loader2, PenLine, Plus, Trash2 } from 'lucide-react';

import { SplashScreen } from '@/components/SplashScreen';
import {
  type CidadeEscolhida,
  SeletorDeCidade,
} from '@/components/geo/SeletorDeCidade';
import { AppShell } from '@/components/layout/AppShell';
import { PageIntro } from '@/components/layout/PageIntro';
import { PlanFeatureGate } from '@/components/subscription/PlanFeatureGate';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import type { ComparacaoGuardada } from '@/lib/conexoes/guardadas';
import type { ConexaoDaAlma } from '@/lib/conexoes/sinastria';

type Ocorrencia = 'anterior' | 'posterior';

interface Nascimento {
  data: string;
  hora: string;
  cidade: CidadeEscolhida | null;
  ocorrencia?: Ocorrencia;
}

const VAZIO: Nascimento = { data: '', hora: '', cidade: null };

type LeituraGuardada = ConexaoDaAlma & { id: string };

const noFormulario = (n: ComparacaoGuardada['outra']): Nascimento => ({
  ...n,
  hora: n.hora ?? '',
});

const dataCurta = (data: string) => data.split('-').reverse().join('/');

async function pedir<T>(
  endereco: string,
  opcoes?: RequestInit
): Promise<{ dados?: T; erro?: string }> {
  try {
    const resposta = await fetch(endereco, {
      credentials: 'include',
      cache: 'no-store',
      ...opcoes,
    });
    const corpo = (await resposta.json().catch(() => null)) as
      (T & { error?: string }) | null;
    if (!resposta.ok || !corpo) {
      return {
        erro: corpo?.error ?? 'Não foi possível concluir agora. Tente de novo.',
      };
    }
    return { dados: corpo };
  } catch {
    return {
      erro: 'Sem conexão com a Lyra. Confira a internet e tente de novo.',
    };
  }
}

const corpoDe = (n: Nascimento) => ({
  data: n.data,
  hora: n.hora || null,
  cidadeId: n.cidade?.id ?? null,
  ...(n.ocorrencia ? { ocorrencia: n.ocorrencia } : {}),
});

/** Campos de data, hora e cidade de uma pessoa. */
function CamposDeNascimento({
  prefixo,
  valor,
  aoMudar,
  dataObrigatoria,
}: {
  prefixo: string;
  valor: Nascimento;
  aoMudar: (n: Nascimento) => void;
  dataObrigatoria: boolean;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${prefixo}-data`}>Data de nascimento</Label>
        <Input
          id={`${prefixo}-data`}
          type="date"
          // O seletor nativo tem largura mínima própria, que cresce com o
          // texto ampliado: min-w-0 deixa o campo encolher com a coluna.
          className="min-w-0"
          required={dataObrigatoria}
          value={valor.data}
          onChange={(e) =>
            aoMudar({ ...valor, data: e.target.value, ocorrencia: undefined })
          }
        />
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${prefixo}-hora`}>Hora (opcional)</Label>
        <Input
          id={`${prefixo}-hora`}
          type="time"
          className="min-w-0"
          value={valor.hora}
          onChange={(e) =>
            aoMudar({ ...valor, hora: e.target.value, ocorrencia: undefined })
          }
        />
      </div>
      <div className="grid min-w-0 gap-1.5 sm:col-span-2">
        <Label htmlFor={`${prefixo}-cidade`}>
          Cidade de nascimento (opcional)
        </Label>
        <SeletorDeCidade
          id={`${prefixo}-cidade`}
          valor={valor.cidade}
          aoEscolher={(cidade) =>
            aoMudar({ ...valor, cidade, ocorrencia: undefined })
          }
          permitirLimpar
        />
      </div>
    </div>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (!itens.length) return null;
  return (
    <div>
      <p className="font-medium">{titulo}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {itens.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Alma Gêmea (tarefa 166): comparação simbólica entre dois mapas ocidentais.
 * Desde a tarefa 285 cada comparação fica guardada na conta, cifrada: a mais
 * recente reabre sozinha e só sai quando a própria pessoa apaga.
 */
function Conexoes() {
  const id = useId();
  const [apelido, setApelido] = useState('');
  const [outra, setOutra] = useState<Nascimento>(VAZIO);
  const [ajustar, setAjustar] = useState(false);
  const [titular, setTitular] = useState<Nascimento>(VAZIO);
  const [consentimento, setConsentimento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<LeituraGuardada | null>(null);
  /** `null` enquanto as comparações guardadas não chegam. */
  const [guardadas, setGuardadas] = useState<ComparacaoGuardada[] | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);

  const preencher = useCallback((item: ComparacaoGuardada) => {
    setApelido(item.apelido);
    setOutra(noFormulario(item.outra));
    setAjustar(item.titular !== null);
    setTitular(item.titular ? noFormulario(item.titular) : VAZIO);
    // Quem guardou já confirmou o consentimento desta pessoa.
    setConsentimento(true);
  }, []);

  const abrir = useCallback(
    async (item: ComparacaoGuardada) => {
      setErro(null);
      setEditando(false);
      setAberta(item.id);
      setLeitura(null);
      preencher(item);
      const { dados, erro: falha } = await pedir<LeituraGuardada>(
        `/api/conexoes/${item.id}`
      );
      if (dados) setLeitura(dados);
      else setErro(falha ?? null);
    },
    [preencher]
  );

  const listar = useCallback(async () => {
    const { dados, erro: falha } = await pedir<{
      guardadas: ComparacaoGuardada[];
    }>('/api/conexoes');
    if (falha) setErro(falha);
    const lista = dados?.guardadas ?? [];
    setGuardadas(lista);
    return lista;
  }, []);

  useEffect(() => {
    let ativo = true;
    void (async () => {
      const [ultima] = await listar();
      if (ativo && ultima) await abrir(ultima);
    })();
    return () => {
      ativo = false;
    };
  }, [abrir, listar]);

  // Horário repetido no fim do horário de verão: a pessoa escolhe qual foi.
  const horarioRepetido = erro?.includes('ocorreu duas vezes') ?? false;
  const repetidoDoTitular = horarioRepetido && erro?.startsWith('Você:');

  async function montar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    if (!consentimento) {
      setErro(
        'Confirme que a outra pessoa compartilhou esses dados com você para esta leitura.'
      );
      return;
    }
    setEnviando(true);
    try {
      const { dados, erro: falha } = await pedir<LeituraGuardada>(
        '/api/conexoes',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...(aberta ? { id: aberta } : {}),
            outra: { ...corpoDe(outra), apelido: apelido.trim() || undefined },
            ...(ajustar ? { titular: corpoDe(titular) } : {}),
            consentimento: true,
          }),
        }
      );
      if (!dados) {
        setErro(falha ?? null);
        return;
      }
      setLeitura(dados);
      setAberta(dados.id);
      setEditando(false);
      await listar();
    } finally {
      setEnviando(false);
    }
  }

  async function apagar() {
    if (!aberta) return;
    const { erro: falha } = await pedir(`/api/conexoes/${aberta}`, {
      method: 'DELETE',
    });
    if (falha) {
      setErro(falha);
      return;
    }
    const [proxima] = await listar();
    if (proxima) await abrir(proxima);
    else comecarOutra();
  }

  function comecarOutra() {
    setAberta(null);
    setEditando(true);
    setLeitura(null);
    setApelido('');
    setOutra(VAZIO);
    setTitular(VAZIO);
    setAjustar(false);
    setConsentimento(false);
    setErro(null);
  }

  function escolherOcorrencia(ocorrencia: Ocorrencia) {
    if (repetidoDoTitular) setTitular((t) => ({ ...t, ocorrencia }));
    else setOutra((o) => ({ ...o, ocorrencia }));
    setErro(null);
  }

  if (guardadas === null) {
    return (
      <div role="status" aria-label="Abrindo as suas comparações">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const atual = guardadas.find((item) => item.id === aberta);
  const mostrarFormulario = editando || guardadas.length === 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      {guardadas.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle as="h2">As suas comparações</CardTitle>
            <CardDescription>
              Ficam guardadas na sua conta, protegidas por criptografia. Só você
              vê, quantas vezes quiser.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div
              role="group"
              aria-label="Pessoas guardadas"
              className="flex flex-wrap gap-2"
            >
              {guardadas.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant={item.id === aberta ? 'default' : 'outline'}
                  aria-pressed={item.id === aberta}
                  className="h-auto min-h-11 max-w-full whitespace-normal break-words"
                  onClick={() => void abrir(item)}
                >
                  {item.apelido || 'Sem apelido'} · {dataCurta(item.outra.data)}
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-11 border-dashed"
                onClick={comecarOutra}
              >
                <Plus aria-hidden="true" className="size-4" />
                Nova pessoa
              </Button>
            </div>
            {atual ? (
              <div className="flex flex-wrap gap-2 border-t border-border/40 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={editando}
                  onClick={() => {
                    if (!editando) preencher(atual);
                    setErro(null);
                    setEditando(!editando);
                  }}
                >
                  <PenLine aria-hidden="true" className="size-4" />
                  {editando ? 'Cancelar alteração' : 'Alterar dados'}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="outline" size="sm">
                      <Trash2 aria-hidden="true" className="size-4" />
                      Apagar
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Apagar {atual.apelido || 'esta pessoa'}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Os dados e a leitura saem da sua conta. Para ver de
                        novo, será preciso digitar tudo outra vez.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Manter</AlertDialogCancel>
                      <AlertDialogAction onClick={() => void apagar()}>
                        Apagar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {!mostrarFormulario && erro ? (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      ) : null}
      {!mostrarFormulario && !leitura && !erro ? (
        <div role="status" aria-label="Montando a leitura">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : null}

      {mostrarFormulario ? (
        <Card>
          <CardHeader>
            <CardTitle>Será que encontrei minha alma gêmea?</CardTitle>
            <CardDescription>
              Compare o seu mapa com o de alguém especial. Com as duas datas, a
              leitura compara os signos do Sol; com data, hora e cidade das duas
              pessoas, compara também Lua, Mercúrio, Vênus e Marte. Fica tudo
              guardado na sua conta: você digita uma vez só.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid grid-cols-[minmax(0,1fr)] gap-5"
              onSubmit={montar}
            >
              <fieldset className="grid min-w-0 gap-3">
                <legend className="text-sm font-medium">A outra pessoa</legend>
                <div className="grid min-w-0 gap-1.5">
                  <Label htmlFor={`${id}-apelido`}>
                    Como chamar na leitura (opcional)
                  </Label>
                  <Input
                    id={`${id}-apelido`}
                    maxLength={40}
                    placeholder="Um apelido basta; não precisa do nome completo"
                    value={apelido}
                    onChange={(e) => setApelido(e.target.value)}
                  />
                </div>
                <CamposDeNascimento
                  prefixo={`${id}-outra`}
                  valor={outra}
                  aoMudar={setOutra}
                  dataObrigatoria
                />
              </fieldset>

              <fieldset className="grid min-w-0 gap-3">
                <legend className="text-sm font-medium">Você</legend>
                <p className="text-sm text-muted-foreground">
                  Usamos a data, a hora e a cidade do seu perfil.
                </p>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id={`${id}-ajustar`}
                    checked={ajustar}
                    onCheckedChange={(v) => setAjustar(v === true)}
                  />
                  <Label htmlFor={`${id}-ajustar`} className="leading-snug">
                    Ajustar os meus dados só nesta comparação (o perfil não
                    muda)
                  </Label>
                </div>
                {ajustar ? (
                  <CamposDeNascimento
                    prefixo={`${id}-titular`}
                    valor={titular}
                    aoMudar={setTitular}
                    dataObrigatoria
                  />
                ) : null}
              </fieldset>

              <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                <Checkbox
                  id={`${id}-consentimento`}
                  checked={consentimento}
                  onCheckedChange={(v) => setConsentimento(v === true)}
                />
                <Label htmlFor={`${id}-consentimento`} className="leading-snug">
                  A outra pessoa compartilhou esses dados comigo e sabe que
                  ficam guardados na minha conta, só para esta leitura
                  simbólica.
                </Label>
              </div>

              {erro ? (
                <div role="alert" className="grid gap-2 text-sm">
                  <p className="text-destructive">{erro}</p>
                  {horarioRepetido ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-9 whitespace-normal"
                        onClick={() => escolherOcorrencia('anterior')}
                      >
                        Foi a primeira vez (antes de atrasar o relógio)
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-9 whitespace-normal"
                        onClick={() => escolherOcorrencia('posterior')}
                      >
                        Foi a segunda vez (depois de atrasar o relógio)
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <Button
                  type="submit"
                  disabled={enviando}
                  className="h-auto min-h-10 max-w-full whitespace-normal"
                >
                  {enviando ? (
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <HeartHandshake aria-hidden="true" className="size-4" />
                  )}
                  {aberta ? 'Salvar e ver de novo' : 'Ver a nossa conexão'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {leitura && !mostrarFormulario ? (
        <section
          aria-live="polite"
          aria-label="Leitura da Alma Gêmea"
          className="grid grid-cols-[minmax(0,1fr)] gap-4"
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
            {leitura.pessoas.map((p) => (
              <Card key={p.rotulo}>
                <CardHeader>
                  <CardTitle className="text-base">{p.rotulo}</CardTitle>
                  <CardDescription>{p.precisao}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-1 text-sm">
                  <p>
                    <span className="font-medium">Sol:</span>{' '}
                    {p.sol.signo ?? p.sol.possiveis.join(' ou ')}
                  </p>
                  {p.posicoes.slice(1).map((x) => (
                    <p key={x.planeta}>
                      <span className="font-medium">{x.nome}:</span> {x.signo} (
                      {x.grau}°)
                    </p>
                  ))}
                  {p.ascendente ? (
                    <p>
                      <span className="font-medium">Ascendente:</span>{' '}
                      {p.ascendente}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>

          {leitura.avisos.length ? (
            <Card>
              <CardContent className="pt-6 text-sm">
                <Lista titulo="Antes de ler" itens={leitura.avisos} />
              </CardContent>
            </Card>
          ) : null}

          {leitura.leituras.map((l) => (
            <Card key={l.condicao ?? 'unica'}>
              <CardHeader>
                <CardTitle className="text-base">
                  {l.condicao ?? 'O que os signos do Sol sugerem'}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <Lista titulo="Pontos de afinidade" itens={l.afinidades} />
                <Lista
                  titulo="Diferenças de comunicação"
                  itens={l.diferencas}
                />
                <Lista titulo="Possíveis tensões" itens={l.tensoes} />
              </CardContent>
            </Card>
          ))}

          {leitura.aspectos.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Aspectos entre os dois mapas
                </CardTitle>
                <CardDescription>
                  Do mais exato ao mais largo. O orbe é a distância, em graus,
                  até o aspecto exato.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2 text-sm">
                  {leitura.aspectos.map((a) => (
                    <li key={`${a.deTitular}-${a.daOutra}-${a.aspecto}`}>
                      {a.texto}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Para conversar</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <ul className="list-disc space-y-1 pl-5">
                {leitura.perguntas.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Como ler esta comparação
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <Lista titulo="O que foi comparado" itens={leitura.comparado} />
              <Lista
                titulo="O que não foi comparado"
                itens={leitura.naoComparado}
              />
              {leitura.sobre.map((t) => (
                <p key={t} className="text-muted-foreground">
                  {t}
                </p>
              ))}
            </CardContent>
          </Card>
        </section>
      ) : null}
    </div>
  );
}

export default function ConexoesPage() {
  const { session } = useAuth();
  if (session === undefined) return <SplashScreen />;
  if (!session) return null;
  return (
    <AppShell>
      <PageIntro
        title="Alma Gêmea"
        description="Uma comparação simbólica entre dois mapas, para conversar e refletir. Sem veredito, sem porcentagem e sem adivinhar o que a outra pessoa sente."
      />
      <PlanFeatureGate features={['vedic_insights']}>
        <Conexoes />
      </PlanFeatureGate>
    </AppShell>
  );
}
