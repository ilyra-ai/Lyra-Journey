'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  HeartHandshake,
  HeartPulse,
  Lightbulb,
  LoaderCircle,
  ScrollText,
  Sprout,
  Users,
  Waves,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { buscarJson } from '@/lib/http/transporte';
import type {
  IdDoVinculo,
  LeituraDoVinculo,
  VinculosFamiliares as Vinculos,
} from '@/lib/lyra/vinculos-familiares';
import type { PlanoComDados } from '@/lib/prevencao/servico';
import type { SituacaoDoExame } from '@/lib/prevencao/plano';
import { cn } from '@/lib/utils';

import {
  AREA,
  CENTRO,
  NOME_NA_CONSTELACAO,
  ROTULOS_DAS_FAMILIAS,
  type Familia,
  pontosDaConstelacao,
  vinculoInicial,
  vinculosDaFamilia,
} from './constelacao-dos-vinculos';
import identidade from '@/components/public/CelestialIdentity.module.css';

import estilo from './VinculosFamiliares.module.css';

const TOM = {
  apoio: {
    rotulo: 'Mais apoio',
    ponto: 'bg-success',
    emoji: '🌿',
  },
  atrito: {
    rotulo: 'Pede atenção',
    ponto: 'bg-warning',
    emoji: '🌊',
  },
  equilibrio: {
    rotulo: 'Em equilíbrio',
    ponto: 'bg-info',
    emoji: '⚖️',
  },
} as const;

/**
 * Rosto de cada vínculo (tarefa 246): emoji e palavra-chave do tema, para a
 * pessoa reconhecer o parente de relance antes de ler o texto.
 */
const JEITO_DO_VINCULO: Record<
  IdDoVinculo,
  { emoji: string; palavra: string }
> = {
  mae: { emoji: '🤱', palavra: 'Acolhimento' },
  pai: { emoji: '🧭', palavra: 'Orientação' },
  'irmaos-mais-novos': { emoji: '🧒', palavra: 'Parceria' },
  'irmaos-mais-velhos': { emoji: '🤝', palavra: 'Rede de apoio' },
  'tios-maternos': { emoji: '💬', palavra: 'Conselho' },
  'avos-paternos': { emoji: '🌳', palavra: 'Tradição' },
  'avos-maternos': { emoji: '🏡', palavra: 'Raízes afetivas' },
  filhos: { emoji: '👶', palavra: 'Criação' },
  conjuge: { emoji: '💞', palavra: 'Parceria de vida' },
  sogra: { emoji: '🌸', palavra: 'Família do par' },
  sogro: { emoji: '🏛️', palavra: 'Família do par' },
  netos: { emoji: '🌱', palavra: 'Continuidade' },
};

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

/**
 * Blocos do detalhe: cada um herda uma cor da paleta do app (as cores de
 * tom da constelação e o dourado principal) pelo `currentColor` do módulo.
 */
const BLOCO = {
  representa: estilo.dourado,
  atrito: estilo.atrito,
  apoio: estilo.apoio,
  reflexao: estilo.equilibrio,
  cuidado: estilo.dourado,
} as const;

const PESO = [
  { valor: 'sim', rotulo: 'Sim, pesa' },
  { valor: 'as-vezes', rotulo: 'Às vezes' },
  { valor: 'nao', rotulo: 'Não pesa' },
] as const;
type Peso = (typeof PESO)[number]['valor'];

const SITUACAO: Record<SituacaoDoExame, { rotulo: string; ponto: string }> = {
  'em-dia': { rotulo: 'Em dia', ponto: 'bg-success' },
  pendente: { rotulo: 'Fazer', ponto: 'bg-warning' },
  vencido: { rotulo: 'Vencido', ponto: 'bg-destructive' },
  conversar: { rotulo: 'Conversar com o médico', ponto: 'bg-info' },
};

const ROTA_DA_PREVENCAO = '/api/prevencao';
type Plano = PlanoComDados | null | 'indisponivel';

async function lerPlanoDePrevencao(): Promise<Plano> {
  const resposta = await buscarJson(ROTA_DA_PREVENCAO, { cache: 'no-store' });
  return resposta.ok ? (resposta.corpo as PlanoComDados) : 'indisponivel';
}
const registrarErroDaPrevencao = (erro: unknown) =>
  console.error('Falha ao carregar a prevenção:', erro);

function Secao({
  icone: Icone,
  emoji,
  titulo,
  tom,
  children,
}: {
  icone: typeof Users;
  emoji: string;
  titulo: string;
  tom: keyof typeof BLOCO;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        'space-y-2 rounded-xl border p-4',
        estilo.bloco,
        BLOCO[tom]
      )}
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <span aria-hidden="true">{emoji}</span>
        {titulo}
        <Icone
          className="ml-auto size-4 text-muted-foreground"
          aria-hidden="true"
        />
      </h3>
      {children}
    </section>
  );
}

/** Avatar do parente: emoji num círculo com a cor do tom. */
function Avatar({
  vinculo,
  grande = false,
}: {
  vinculo: LeituraDoVinculo;
  grande?: boolean;
}) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 bg-background shadow-sm',
        estilo.avatar,
        estilo[vinculo.tom],
        grande ? 'size-14 text-3xl' : 'size-11 text-2xl'
      )}
      aria-hidden="true"
    >
      {JEITO_DO_VINCULO[vinculo.id].emoji}
    </span>
  );
}

function Contagem({ vinculo }: { vinculo: LeituraDoVinculo }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>
        🌱 {vinculo.apoios.length}{' '}
        {vinculo.apoios.length === 1 ? 'sinal de apoio' : 'sinais de apoio'}
      </span>
      <span>
        🌊 {vinculo.atritos.length}{' '}
        {vinculo.atritos.length === 1
          ? 'ponto de atenção'
          : 'pontos de atenção'}
      </span>
    </p>
  );
}

function Lista({
  itens,
  vazio,
  marcador = '•',
}: {
  itens: readonly string[];
  vazio: string;
  marcador?: string;
}) {
  return itens.length > 0 ? (
    <ul className="space-y-2 text-sm leading-6 text-foreground/90">
      {itens.map((item) => (
        <li key={item} className="flex gap-2">
          <span aria-hidden="true" className="shrink-0">
            {marcador}
          </span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm leading-6 text-muted-foreground">{vazio}</p>
  );
}

/**
 * Cuidar de você (tarefa 213): a pessoa diz se o vínculo pesa, e ao lado
 * aparecem os exames de prevenção indicados pela idade e pelo corpo, do
 * catálogo oficial do motor. Não associa doença a conflito: o estresse que
 * pesa é motivo para cuidar também do corpo, com os exames em dia.
 */
function CuidarDeVoce({
  vinculo,
  plano,
  carregando,
  aoResponder,
}: {
  vinculo: LeituraDoVinculo;
  plano: PlanoComDados | null | 'indisponivel';
  carregando: boolean;
  aoResponder: (id: IdDoVinculo, peso: Peso) => void;
}) {
  if (plano === 'indisponivel') {
    return (
      <p className="text-sm leading-6 text-muted-foreground">
        A prevenção não está disponível no seu plano agora.
      </p>
    );
  }
  if (!plano) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Carregando a sua prevenção…
      </p>
    );
  }
  const resposta = plano.vinculosRespondidos[vinculo.id] as Peso | undefined;
  const exames = plano.itens.filter((item) => item.situacao !== 'em-dia');
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="text-sm leading-6 text-foreground/90">
          Este vínculo pesa para você hoje?
        </legend>
        <div className="flex flex-wrap gap-2">
          {PESO.map((opcao) => (
            <Button
              key={opcao.valor}
              type="button"
              size="sm"
              variant={resposta === opcao.valor ? 'default' : 'outline'}
              aria-pressed={resposta === opcao.valor}
              disabled={carregando}
              onClick={() => aoResponder(vinculo.id, opcao.valor)}
            >
              {opcao.rotulo}
            </Button>
          ))}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          A resposta fica só com você e ajuda a Lyra a lembrar do cuidado com o
          estresse.
        </p>
      </fieldset>

      {resposta && resposta !== 'nao' && plano.estresse ? (
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm leading-6 text-foreground/90">
          {plano.estresse.texto}
        </p>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">
          {exames.length
            ? 'Exames de prevenção indicados para você agora'
            : 'Seus exames de prevenção estão em dia.'}
        </p>
        {exames.length ? (
          <ul className="space-y-2">
            {exames.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-border p-3"
              >
                <span
                  className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    SITUACAO[item.situacao].ponto
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    {item.nome}{' '}
                    <span className="font-normal text-muted-foreground">
                      · {SITUACAO[item.situacao].rotulo}
                    </span>
                  </span>
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {item.motivo}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-xs leading-5 text-muted-foreground">{plano.aviso}</p>
      </div>
    </div>
  );
}

/**
 * Vínculos familiares no painel principal (tarefas 208, 213 e 240): uma
 * constelação com "Você" no centro e os parentes ao redor, coloridos pelo
 * tom da leitura, em duas famílias. Tocar num parente mostra o resumo e a
 * pergunta "Este vínculo pesa para você hoje?"; "Ver leitura completa" abre
 * a leitura simbólica do mapa védico e o cuidado com a prevenção. Sem
 * diagnóstico nem previsão, e sem relacionar conflito a doença.
 */
export function VinculosFamiliares({
  dados,
  className,
  abrirTodos = false,
  aoFecharTodos,
}: {
  dados: Vinculos | null;
  className?: string;
  /** "Parentesco" no menu principal abre a tela completa (tarefa 239). */
  abrirTodos?: boolean;
  aoFecharTodos?: () => void;
}) {
  const [todosPeloBotao, setTodosAbertos] = useState(false);
  const todosAbertos = todosPeloBotao || abrirTodos;
  const [aberto, setAberto] = useState<LeituraDoVinculo | null>(null);
  const [planoSalvo, setPlano] = useState<Plano>(null);
  const [salvando, setSalvando] = useState(false);
  const [familia, setFamilia] = useState<Familia>('origem');
  const [escolhido, setEscolhido] = useState<IdDoVinculo | null>(null);
  // A resposta "pesa?" aparece já no cartão, então a prevenção é lida junto.
  const prevencao = useKeyedResource<Plano>(
    dados ? 'prevencao' : null,
    lerPlanoDePrevencao,
    registrarErroDaPrevencao,
    null
  );
  const plano = planoSalvo ?? prevencao.data;
  // Sem referência confiável no mapa (sem hora e com a Lua mudando de
  // signo no dia), o cartão explica o que falta em vez de sumir: assim
  // "Parentesco" no menu (tarefa 239) sempre leva a uma resposta.
  if (!dados) {
    return (
      <section
        className={cn('flex min-h-0 flex-col gap-3 p-5 sm:p-6', className)}
        aria-labelledby="titulo-vinculos"
        data-vinculos="indisponiveis"
      >
        <h2
          id="titulo-vinculos"
          className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground"
        >
          <Users className="size-6 text-primary" aria-hidden="true" />
          Vínculos familiares
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Para ler os vínculos com a sua família, a Lyra precisa da hora de
          nascimento: no dia em que você nasceu a Lua mudou de signo, e sem a
          hora o mapa não tem uma referência segura.
        </p>
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Informar a hora no perfil
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  function abrirVinculo(vinculo: LeituraDoVinculo) {
    setAberto(vinculo);
  }

  const daFamilia = vinculosDaFamilia(dados.vinculos, familia);
  const selecionado =
    daFamilia.find((item) => item.id === escolhido) ??
    vinculoInicial(daFamilia);
  const pontos = pontosDaConstelacao(daFamilia.length);
  const respostaDoSelecionado =
    plano && plano !== 'indisponivel' && selecionado
      ? (plano.vinculosRespondidos[selecionado.id] as Peso | undefined)
      : undefined;

  async function responder(id: IdDoVinculo, peso: Peso) {
    setSalvando(true);
    const resposta = await buscarJson(ROTA_DA_PREVENCAO, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo: 'vinculo', vinculoId: id, pesa: peso }),
    });
    setSalvando(false);
    if (!resposta.ok) {
      toast.error('Não foi possível salvar a resposta.', {
        description: resposta.falha.message,
      });
      return;
    }
    setPlano(resposta.corpo as PlanoComDados);
  }

  return (
    <section
      className={cn(estilo.cartao, className)}
      aria-labelledby="titulo-vinculos"
    >
      <div className={estilo.topo}>
        <div className="min-w-0">
          <h2 id="titulo-vinculos" className={estilo.titulo}>
            Seus vínculos
          </h2>
          <p className={cn(estilo.dica, estilo.dicaTopo)}>
            Toque em uma pessoa para ver o que o seu mapa diz.
          </p>
        </div>
        <div
          className={estilo.familias}
          role="group"
          aria-label="Qual família mostrar"
        >
          {(Object.keys(ROTULOS_DAS_FAMILIAS) as Familia[]).map((chave) => (
            <button
              key={chave}
              type="button"
              aria-pressed={familia === chave}
              onClick={() => {
                setFamilia(chave);
                setEscolhido(null);
              }}
            >
              {ROTULOS_DAS_FAMILIAS[chave]}
            </button>
          ))}
        </div>
      </div>

      <div
        className={estilo.constelacao}
        role="group"
        aria-label={`Parentes da ${ROTULOS_DAS_FAMILIAS[familia].toLowerCase()}`}
      >
        <svg
          viewBox={`0 0 ${AREA.largura} ${AREA.altura}`}
          aria-hidden="true"
          preserveAspectRatio="none"
          className={estilo.desenho}
        >
          <ellipse
            cx={CENTRO.x}
            cy={CENTRO.y}
            rx={175}
            ry={86}
            className={estilo.orbita}
          />
          {daFamilia.map((vinculo, indice) => (
            <line
              key={vinculo.id}
              x1={CENTRO.x}
              y1={CENTRO.y}
              x2={pontos[indice].x}
              y2={pontos[indice].y}
              className={cn(
                estilo.linha,
                estilo[vinculo.tom],
                vinculo.id === selecionado?.id && estilo.linhaAtiva
              )}
            />
          ))}
        </svg>
        <span className={estilo.voce} aria-hidden="true">
          Você
        </span>
        {daFamilia.map((vinculo, indice) => (
          <button
            key={vinculo.id}
            type="button"
            className={cn(
              estilo.no,
              estilo[vinculo.tom],
              pontos[indice].rotuloAoLado && estilo.rotuloAoLado
            )}
            style={{
              left: `${pontos[indice].esquerda}%`,
              top: `${pontos[indice].topo}%`,
            }}
            aria-pressed={vinculo.id === selecionado?.id}
            aria-label={`${vinculo.nome}: ${TOM[vinculo.tom].rotulo}`}
            onClick={() => setEscolhido(vinculo.id)}
          >
            <span className={estilo.ponto} aria-hidden="true" />
            <span className={estilo.nome} aria-hidden="true">
              {NOME_NA_CONSTELACAO[vinculo.id] ?? vinculo.nome}
            </span>
          </button>
        ))}
      </div>

      <div className={estilo.rodape}>
        <ul className={estilo.legenda} aria-label="Legenda das cores">
          {(['apoio', 'equilibrio', 'atrito'] as const).map((tom) => (
            <li key={tom}>
              <span
                className={cn(estilo.ponto, estilo[tom])}
                aria-hidden="true"
              />
              {TOM[tom].rotulo}
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={estilo.verTodos}
          onClick={() => setTodosAbertos(true)}
        >
          Ver todos
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      {selecionado ? (
        <div className={estilo.detalhe} aria-live="polite">
          <div className={estilo.detalheTopo}>
            <h3>{selecionado.nome}</h3>
            <span className={cn(estilo.chip, estilo[selecionado.tom])}>
              {TOM[selecionado.tom].rotulo}
            </span>
            <button
              type="button"
              className={estilo.leituraCompleta}
              onClick={() => abrirVinculo(selecionado)}
            >
              Ver leitura completa
            </button>
          </div>
          <p className={estilo.resumo}>{selecionado.resumo}</p>
          {plano === 'indisponivel' ? null : (
            <div
              className={estilo.peso}
              role="group"
              aria-label="Este vínculo pesa para você hoje?"
            >
              <span aria-hidden="true">Pesa para você hoje?</span>
              {PESO.map((opcao) => (
                <button
                  key={opcao.valor}
                  type="button"
                  aria-pressed={respostaDoSelecionado === opcao.valor}
                  disabled={salvando || !plano}
                  onClick={() => void responder(selecionado.id, opcao.valor)}
                >
                  {opcao.rotulo}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className={estilo.dica}>
          O seu mapa não trouxe leitura para esta família.
        </p>
      )}

      {/* Tela completa: todos os vínculos com o resumo de cada um. */}
      <Dialog
        open={todosAbertos}
        onOpenChange={(valor) => {
          setTodosAbertos(valor);
          if (!valor) aoFecharTodos?.();
        }}
      >
        <DialogContent
          className={cn(
            'max-h-[90dvh] overflow-y-auto sm:max-w-5xl',
            identidade.theme,
            estilo.janela
          )}
        >
          <div className="space-y-4">
            <div className="space-y-1 pr-6">
              <DialogTitle className="flex items-center gap-2 text-3xl">
                <Users className="size-6 text-primary" aria-hidden="true" />
                Vínculos familiares no seu mapa
              </DialogTitle>
              <DialogDescription className="leading-6">
                Toque em um parente para ver o que fortalece o laço, o que pede
                atenção e o que refletir. É uma leitura simbólica do mapa
                védico, para reflexão: não descreve as pessoas reais.
              </DialogDescription>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dados.vinculos.map((vinculo) => (
                <li key={vinculo.id} className="min-w-0">
                  <button
                    type="button"
                    className={cn(
                      'group relative flex h-full w-full flex-col gap-3 overflow-hidden rounded-xl border border-border bg-background p-4 pl-5 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0'
                    )}
                    onClick={() => abrirVinculo(vinculo)}
                  >
                    <span
                      className={cn(estilo.faixa, estilo[vinculo.tom])}
                      aria-hidden="true"
                    />
                    <span className="flex items-center gap-3">
                      <Avatar vinculo={vinculo} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg font-semibold leading-tight text-foreground">
                          {vinculo.nome}
                        </span>
                        <span className="block text-xs font-medium uppercase tracking-wide text-primary">
                          {JEITO_DO_VINCULO[vinculo.id].palavra}
                        </span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        estilo.chip,
                        estilo[vinculo.tom],
                        'self-start font-medium'
                      )}
                    >
                      {TOM[vinculo.tom].emoji} {TOM[vinculo.tom].rotulo}
                    </span>
                    <span className="line-clamp-2 text-sm leading-6 text-foreground/90">
                      Fala de {vinculo.tema}.
                    </span>
                    <Contagem vinculo={vinculo} />
                    <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
                      Ver a leitura
                      <ChevronRight
                        className="size-4 transition group-hover:translate-x-0.5 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs leading-5 text-muted-foreground">
              {dados.limite} Primos e tios paternos não têm regra fixa na
              tradição e não aparecem aqui.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detalhe de um parente, por cima da tela completa quando aberta. */}
      <Dialog
        open={aberto !== null}
        onOpenChange={(valor) => {
          if (!valor) setAberto(null);
        }}
      >
        <DialogContent
          className={cn(
            'max-h-[90dvh] overflow-y-auto sm:max-w-2xl',
            identidade.theme,
            estilo.janela
          )}
        >
          {aberto ? (
            <div className="space-y-4">
              <div className="flex items-start gap-4 pr-6">
                <Avatar vinculo={aberto} grande />
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">
                    {JEITO_DO_VINCULO[aberto.id].palavra}
                  </p>
                  <DialogTitle className="text-3xl leading-tight">
                    {aberto.nome}
                  </DialogTitle>
                  <span
                    className={cn(
                      estilo.chip,
                      estilo[aberto.tom],
                      'inline-block font-medium'
                    )}
                  >
                    {TOM[aberto.tom].emoji} {TOM[aberto.tom].rotulo}
                  </span>
                </div>
              </div>
              <DialogDescription className="text-sm leading-6 text-foreground/90">
                {aberto.resumo}
              </DialogDescription>
              <Secao
                icone={HeartHandshake}
                emoji="💛"
                titulo="O que este vínculo representa"
                tom="representa"
              >
                <p className="text-sm leading-6 text-foreground/90">
                  {maiuscula(aberto.tema)}.
                </p>
              </Secao>
              <div className="grid gap-4 md:grid-cols-2">
                <Secao
                  icone={Waves}
                  emoji="🌊"
                  titulo="Pontos de atenção"
                  tom="atrito"
                >
                  <Lista
                    itens={aberto.atritos}
                    marcador="•"
                    vazio="O mapa não mostra sinais tradicionais de atrito neste vínculo."
                  />
                </Secao>
                <Secao
                  icone={Sprout}
                  emoji="🌱"
                  titulo="O que fortalece"
                  tom="apoio"
                >
                  <Lista
                    itens={aberto.apoios}
                    marcador="•"
                    vazio="O mapa não mostra sinais tradicionais de apoio destacados neste vínculo."
                  />
                </Secao>
              </div>
              {aberto.reflexoes.length ? (
                <Secao
                  icone={Lightbulb}
                  emoji="💭"
                  titulo="Para refletir"
                  tom="reflexao"
                >
                  <Lista itens={aberto.reflexoes} marcador="→" vazio="" />
                </Secao>
              ) : null}
              <Secao
                icone={HeartPulse}
                emoji="🩺"
                titulo="Cuidar de você"
                tom="cuidado"
              >
                {salvando ? (
                  <p
                    role="status"
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <LoaderCircle
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    Salvando…
                  </p>
                ) : null}
                <CuidarDeVoce
                  vinculo={aberto}
                  plano={plano}
                  carregando={salvando}
                  aoResponder={(id, peso) => void responder(id, peso)}
                />
              </Secao>
              <details className="group rounded-xl border border-border px-4 py-3 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-foreground">
                  <ScrollText
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  De onde vem esta leitura
                  <ChevronRight
                    className="ml-auto size-4 transition group-open:rotate-90 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </summary>
                <div className="mt-2 space-y-2">
                  <p className="leading-6 text-foreground/90">
                    {aberto.origem}
                  </p>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {dados.limite}
                  </p>
                </div>
              </details>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
