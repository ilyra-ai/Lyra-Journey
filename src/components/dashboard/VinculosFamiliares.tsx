'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronRight,
  HeartHandshake,
  Scale,
  Sparkles,
  TriangleAlert,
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
import { CruzamentoComParente } from './CruzamentoComParente';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogSelo,
  DialogTitle,
} from '@/components/ui/dialog';
import { OrnamentoDoPopup } from '@/components/ui/cabecalho-do-popup';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { buscarJson } from '@/lib/http/transporte';
import {
  type IdDoVinculo,
  type LeituraDoVinculo,
  NOMES_DOS_VINCULOS,
  type PesoDoVinculo,
  type PesosDosVinculos,
  ponderarVinculos,
  type VinculosFamiliares as Vinculos,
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
  vinculosEmDestaque,
  vinculosDaFamilia,
} from './constelacao-dos-vinculos';
import type { PedidoDeParentesco } from './navegacao-do-painel';
import identidade from '@/components/public/CelestialIdentity.module.css';

import { ILUSTRACAO_DO_VINCULO, JEITO_DO_VINCULO } from './parentes';
import {
  MolduraCelestial,
  hospedeiroDaMoldura,
  type NivelDaMoldura,
} from './MolduraCelestial';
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

/** Ícone do selo de tom (traço fino, como a referência da tarefa 254). */
const ICONE_DO_TOM = {
  apoio: Sprout,
  equilibrio: Scale,
  atrito: TriangleAlert,
} as const;

function SeloDoTom({ tom }: { tom: LeituraDoVinculo['tom'] }) {
  const Icone = ICONE_DO_TOM[tom];
  return (
    <span
      className={cn(
        estilo.chip,
        estilo[tom],
        'inline-flex items-center gap-1.5 self-start whitespace-nowrap font-medium'
      )}
    >
      <Icone className="size-3.5" aria-hidden="true" />
      {TOM[tom].rotulo}
    </span>
  );
}

/** Órbitas tracejadas (a dos parentes é a de 175 x 86). */
const ORBITAS = [
  { rx: 175, ry: 86 },
  { rx: 112, ry: 56 },
  { rx: 64, ry: 46 },
] as const;

/** Estrelinhas e grãos de poeira nas órbitas, em % da área do desenho. */
const ENFEITES = [
  { esquerda: 31, topo: 10, estrela: true },
  { esquerda: 77, topo: 13, estrela: true },
  { esquerda: 7.5, topo: 47, estrela: true },
  { esquerda: 92.5, topo: 47, estrela: true },
  { esquerda: 22, topo: 86, estrela: true },
  { esquerda: 59, topo: 25, estrela: true },
  { esquerda: 38, topo: 14, estrela: false },
  { esquerda: 82, topo: 27, estrela: false },
  { esquerda: 27, topo: 69, estrela: false },
  { esquerda: 65, topo: 72, estrela: false },
  { esquerda: 28, topo: 47, estrela: false },
  { esquerda: 72, topo: 47, estrela: false },
] as const;

/** "Você" dentro de uma bússola dourada, como no anexo da tarefa 321. */
function Bussola() {
  return (
    <svg viewBox="0 0 100 100" className={estilo.bussola}>
      <path
        d="M50 2L55 45L98 50L55 55L50 98L45 55L2 50L45 45Z"
        className={estilo.rosa}
      />
      <circle cx="50" cy="50" r="40" className={estilo.anel} />
      <circle cx="50" cy="50" r="35" className={estilo.anelFino} />
      {Array.from({ length: 24 }, (_, indice) => (
        <line
          key={indice}
          x1="50"
          y1="16"
          x2="50"
          y2={indice % 6 === 0 ? 22 : 19}
          transform={`rotate(${indice * 15} 50 50)`}
          className={estilo.tique}
        />
      ))}
      <circle cx="50" cy="50" r="26" className={estilo.miolo} />
    </svg>
  );
}

const ROTULO_DO_FILTRO = {
  apoio: () => 'com mais apoio',
  equilibrio: () => 'em equilíbrio',
  atrito: (n: number) => (n === 1 ? 'pede atenção' : 'pedem atenção'),
} as const;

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
type Peso = PesoDoVinculo;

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

/**
 * Ilustração do parente (tarefa 254): arte enviada pelo titular, com fundo
 * transparente, no lugar de ícones genéricos.
 */
function Avatar({
  vinculo,
  grande = false,
  pequeno = false,
}: {
  vinculo: LeituraDoVinculo;
  grande?: boolean;
  pequeno?: boolean;
}) {
  return (
    <Image
      src={ILUSTRACAO_DO_VINCULO[vinculo.id]}
      alt=""
      aria-hidden="true"
      sizes={grande ? '96px' : pequeno ? '44px' : '84px'}
      className={cn(
        'shrink-0 object-contain drop-shadow-[0_6px_10px_rgb(60_40_10/0.18)]',
        grande ? 'size-24' : pequeno ? 'size-11' : 'size-[72px] sm:size-[84px]'
      )}
    />
  );
}

function Contagem({ vinculo }: { vinculo: LeituraDoVinculo }) {
  const apoios = vinculo.apoios.length;
  const atritos = vinculo.atritos.length;
  return (
    <p className={estilo.contagem}>
      <span>
        <Sprout className={estilo.iconeApoio} aria-hidden="true" />
        {apoios} {apoios === 1 ? 'sinal de apoio' : 'sinais de apoio'}
      </span>
      <span>
        {atritos ? (
          <TriangleAlert className={estilo.iconeAtrito} aria-hidden="true" />
        ) : (
          <Check className={estilo.iconeApoio} aria-hidden="true" />
        )}
        {atritos} {atritos === 1 ? 'ponto de atenção' : 'pontos de atenção'}
      </span>
    </p>
  );
}

/**
 * Enfeite celeste no canto do cartão (lua, estrela ou constelação), como na
 * referência: varia de um cartão para o outro.
 */
function Enfeite({ variante }: { variante: number }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={estilo.enfeite}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {variante === 0 ? (
        <>
          <path d="M38 10a18 18 0 1 0 12 30A15 15 0 0 1 38 10z" />
          <path d="M14 14l1.5 3.5L19 19l-3.5 1.5L14 24l-1.5-3.5L9 19l3.5-1.5z" />
        </>
      ) : variante === 1 ? (
        <>
          <path d="M30 6l4 20 20 4-20 4-4 20-4-20-20-4 20-4z" />
          <circle cx="50" cy="12" r="1.6" fill="currentColor" />
          <circle cx="12" cy="48" r="1.2" fill="currentColor" />
        </>
      ) : (
        <>
          <path d="M8 44l14-10 12 6 18-24" opacity="0.8" />
          {[
            [8, 44],
            [22, 34],
            [34, 40],
            [52, 16],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="2.2"
              fill="currentColor"
            />
          ))}
          <path d="M44 46l1.2 2.8L48 50l-2.8 1.2L44 54l-1.2-2.8L40 50l2.8-1.2z" />
        </>
      )}
    </svg>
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
          A resposta fica guardada na sua conta e muda o que a Lyra mostra deste
          vínculo no Painel, no Parentesco e na conversa.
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
  dados: doMapa,
  pesos,
  className,
  pedido = null,
  aoAtenderPedido,
  moldura,
}: {
  /** Moldura celestial do cartão (tarefa 332). */
  moldura?: NivelDaMoldura;
  dados: Vinculos | null;
  /** Respostas já gravadas, para a leitura nascer com elas (tarefa 277). */
  pesos?: PesosDosVinculos;
  className?: string;
  /** "Parentesco" no menu abre todos ou um parente (tarefas 239 e 275). */
  pedido?: PedidoDeParentesco | null;
  aoAtenderPedido?: () => void;
}) {
  const [todosPeloBotao, setTodosAbertos] = useState(false);
  // Quem abriu a janela de todos os vínculos (Ver todos ou o convite do
  // topo, tarefa 374) recebe o foco de volta ao fechar: sem DialogTrigger,
  // o Radix não sabe para onde devolver e o foco caía no início da página.
  const origemDoFoco = useRef<HTMLElement | null>(null);
  const todosAbertos = todosPeloBotao || pedido === 'todos';
  const [idEscolhido, setAberto] = useState<IdDoVinculo | null>(null);
  const idAberto = idEscolhido ?? (pedido === 'todos' ? null : pedido);
  const [planoSalvo, setPlano] = useState<Plano>(null);
  const [salvando, setSalvando] = useState(false);
  const [familia, setFamilia] = useState<Familia>('origem');
  const [filtro, setFiltro] = useState<LeituraDoVinculo['tom'] | 'todos'>(
    'todos'
  );
  const [escolhido, setEscolhido] = useState<IdDoVinculo | null>(null);
  // A resposta "pesa?" aparece já no cartão, então a prevenção é lida junto.
  const prevencao = useKeyedResource<Plano>(
    doMapa ? 'prevencao' : null,
    lerPlanoDePrevencao,
    registrarErroDaPrevencao,
    null
  );
  const plano = planoSalvo ?? prevencao.data;
  // A resposta "pesa para você hoje?" refaz tom, alertas e ordem na hora.
  const respondidos =
    plano && plano !== 'indisponivel' ? plano.vinculosRespondidos : pesos;
  const dados = doMapa && ponderarVinculos(doMapa, respondidos ?? {});
  const aberto = dados?.vinculos.find((v) => v.id === idAberto) ?? null;
  // Sem referência confiável no mapa (sem hora e com a Lua mudando de
  // signo no dia), o cartão explica o que falta em vez de sumir: assim
  // "Parentesco" no menu (tarefa 239) sempre leva a uma resposta.
  if (!dados) {
    return (
      <section
        className={cn(
          'flex min-h-0 flex-col gap-3 p-5 sm:p-6',
          moldura && hospedeiroDaMoldura,
          className
        )}
        aria-labelledby="titulo-vinculos"
        data-vinculos="indisponiveis"
      >
        {moldura ? <MolduraCelestial nivel={moldura} /> : null}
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
    setAberto(vinculo.id);
  }

  const daFamilia = vinculosDaFamilia(dados.vinculos, familia);
  const emDestaque = vinculosEmDestaque(dados.vinculos, familia, escolhido);
  const selecionado = daFamilia.find((item) => item.id === emDestaque[0]?.id);
  const pedemAtencao = dados.vinculos.filter((v) => v.tom === 'atrito').length;
  const vinculosDoMapa = dados.vinculos;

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
    // Quem está em foco continua na tela mesmo quando deixa de pedir atenção.
    if (selecionado?.id === id) setEscolhido(id);
    const nome = NOMES_DOS_VINCULOS[id];
    toast.success('Leitura atualizada.', {
      description:
        peso === 'nao'
          ? `${nome}: não vai mais aparecer entre os que pedem atenção. Você pode mudar quando quiser.`
          : peso === 'sim'
            ? `${nome}: passa a vir primeiro.`
            : `${nome}: a Lyra vai considerar que pesa às vezes.`,
    });
  }

  // Cartão de um parente em destaque, usado na coluna única do celular e
  // nas duas colunas do computador (tarefa 382).
  function detalhe(vinculo: LeituraDoVinculo) {
    return (
      <div
        key={vinculo.id}
        className={cn(estilo.detalhe, estilo[`tom-${vinculo.tom}`])}
        data-vinculo={vinculo.id}
      >
        <div className={estilo.detalheTopo}>
          <Avatar vinculo={vinculo} pequeno />
          <div className={estilo.detalheNome}>
            <h3>{vinculo.nome}</h3>
            <span className={estilo.palavra}>
              {JEITO_DO_VINCULO[vinculo.id].palavra}
            </span>
            <SeloDoTom tom={vinculo.tom} />
          </div>
          {/* Só o ícone (tarefa 341); o nome do parente fica no rótulo. */}
          <button
            type="button"
            className={estilo.leituraCompleta}
            aria-label={`Ver leitura completa de ${vinculo.nome}`}
            title="Ver leitura completa"
            onClick={() => abrirVinculo(vinculo)}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // Uma constelação por família (tarefa 380): no computador as duas ficam
  // lado a lado; no celular e no tablet aparece só a escolhida nos botões.
  function constelacao(chave: Familia) {
    const daChave = vinculosDaFamilia(vinculosDoMapa, chave);
    const pontos = pontosDaConstelacao(daChave.length);
    return (
      <div
        className={estilo.constelacao}
        role="group"
        aria-label={`Parentes da ${ROTULOS_DAS_FAMILIAS[chave].toLowerCase()}`}
      >
        <svg
          viewBox={`0 0 ${AREA.largura} ${AREA.altura}`}
          aria-hidden="true"
          preserveAspectRatio="none"
          className={estilo.desenho}
        >
          {/* Órbitas do anexo da tarefa 321: a de fora contínua, as de
                dentro tracejadas; os parentes ficam na do meio. */}
          <ellipse
            cx={CENTRO.x}
            cy={CENTRO.y}
            rx={214}
            ry={110}
            className={estilo.orbitaExterna}
          />
          {ORBITAS.map((orbita) => (
            <ellipse
              key={orbita.rx}
              cx={CENTRO.x}
              cy={CENTRO.y}
              rx={orbita.rx}
              ry={orbita.ry}
              className={estilo.orbita}
            />
          ))}
          {/* Raios da bússola, fracos, saindo de "Você". */}
          <line
            x1={CENTRO.x - 120}
            y1={CENTRO.y}
            x2={CENTRO.x + 120}
            y2={CENTRO.y}
            className={estilo.raio}
          />
          <line
            x1={CENTRO.x}
            y1={CENTRO.y - 70}
            x2={CENTRO.x}
            y2={CENTRO.y + 92}
            className={estilo.raio}
          />
          {daChave.map((vinculo, indice) => (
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
        {ENFEITES.map((enfeite) => (
          <span
            key={`${enfeite.esquerda}-${enfeite.topo}`}
            className={enfeite.estrela ? estilo.estrela : estilo.poeira}
            style={{ left: `${enfeite.esquerda}%`, top: `${enfeite.topo}%` }}
            aria-hidden="true"
          >
            {enfeite.estrela ? '✦' : null}
          </span>
        ))}
        <span className={estilo.voce} aria-hidden="true">
          <Bussola />
          <span>Você</span>
        </span>
        {daChave.map((vinculo, indice) => (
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
            onClick={() => {
              setFamilia(chave);
              setEscolhido(vinculo.id);
            }}
          >
            <span className={estilo.ponto} aria-hidden="true" />
            <span className={estilo.nome} aria-hidden="true">
              {NOME_NA_CONSTELACAO[vinculo.id] ?? vinculo.nome}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <section
      className={cn(estilo.cartao, moldura && hospedeiroDaMoldura, className)}
      aria-labelledby="titulo-vinculos"
    >
      {moldura ? <MolduraCelestial nivel={moldura} /> : null}
      <div className={estilo.topo}>
        <div className="min-w-0">
          <h2 id="titulo-vinculos" className={estilo.titulo}>
            <span className={estilo.brilho} aria-hidden="true">
              ✦
            </span>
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

      <div className={estilo.familiasLadoALado}>
        {(Object.keys(ROTULOS_DAS_FAMILIAS) as Familia[]).map((chave) => (
          <div
            key={chave}
            className={estilo.umaFamilia}
            data-ativa={familia === chave}
          >
            <h3 className={estilo.nomeDaFamilia}>
              {ROTULOS_DAS_FAMILIAS[chave]}
            </h3>
            {constelacao(chave)}
          </div>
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
        {pedemAtencao > 1 ? (
          <p className={estilo.quantosPedem}>{pedemAtencao} pedem atenção</p>
        ) : null}
        <button
          type="button"
          className={estilo.verTodos}
          onClick={() => setTodosAbertos(true)}
        >
          Ver todos
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      {/* Celular e tablet: a família escolhida nos botões, com os que pedem
          atenção das duas famílias. */}
      <div className={estilo.atencaoUnica}>
        {emDestaque.length ? (
          emDestaque.map(detalhe)
        ) : (
          <p className={estilo.dica}>
            O seu mapa não trouxe leitura para esta família.
          </p>
        )}
      </div>
      {/* Computador (tarefa 382): uma coluna por família, logo abaixo da
          constelação dela, cada uma com os seus que pedem atenção. */}
      <div className={estilo.atencaoLadoALado}>
        {(Object.keys(ROTULOS_DAS_FAMILIAS) as Familia[]).map((chave) => {
          const lista = vinculosEmDestaque(
            vinculosDoMapa,
            chave,
            escolhido,
            true
          );
          return (
            <div
              key={chave}
              className={estilo.colunaDeAtencao}
              aria-label={`Em destaque: ${ROTULOS_DAS_FAMILIAS[chave]}`}
              role="group"
            >
              {lista.length ? (
                lista.map(detalhe)
              ) : (
                <p className={estilo.dica}>
                  O seu mapa não trouxe leitura para esta família.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Tela completa: todos os vínculos com o resumo de cada um. */}
      <Dialog
        open={todosAbertos}
        onOpenChange={(valor) => {
          setTodosAbertos(valor);
          if (!valor) aoAtenderPedido?.();
        }}
      >
        <DialogContent
          className={cn('sm:max-w-6xl sm:p-8', identidade.theme, estilo.janela)}
          onOpenAutoFocus={() => {
            origemDoFoco.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
          }}
          onCloseAutoFocus={(evento) => {
            const origem = origemDoFoco.current;
            if (origem?.isConnected) {
              evento.preventDefault();
              origem.focus();
            }
          }}
        >
          <div className="min-w-0 space-y-5">
            <header className="flex items-start gap-4 pr-10 sm:pr-12">
              <OrnamentoDoPopup className={estilo.ornamento} />
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <DialogTitle className="text-3xl leading-tight sm:text-4xl">
                    Vínculos familiares no seu mapa
                  </DialogTitle>
                  <DialogSelo>
                    <Sparkles className="size-3" aria-hidden="true" />
                    Leitura do mapa védico
                  </DialogSelo>
                </div>
                <div
                  className={estilo.filtros}
                  role="group"
                  aria-label="Filtrar vínculos pelo tom"
                >
                  <button
                    type="button"
                    aria-pressed={filtro === 'todos'}
                    onClick={() => setFiltro('todos')}
                  >
                    Todos ({dados.vinculos.length})
                  </button>
                  {(['apoio', 'equilibrio', 'atrito'] as const).map((tom) => {
                    const total = dados.vinculos.filter(
                      (v) => v.tom === tom
                    ).length;
                    return total ? (
                      <button
                        key={tom}
                        type="button"
                        className={estilo[tom]}
                        aria-pressed={filtro === tom}
                        onClick={() =>
                          setFiltro(filtro === tom ? 'todos' : tom)
                        }
                      >
                        <span
                          className={estilo.pontoFiltro}
                          aria-hidden="true"
                        />
                        <span className="text-foreground">
                          {total} {ROTULO_DO_FILTRO[tom](total)}
                        </span>
                      </button>
                    ) : null;
                  })}
                </div>
                <DialogDescription className="max-w-2xl text-sm leading-6">
                  Toque em um parente para ver o que fortalece o laço, o que
                  pede atenção e o que refletir. É uma leitura simbólica do mapa
                  védico, para reflexão: não descreve as pessoas reais.
                </DialogDescription>
              </div>
            </header>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {dados.vinculos
                .filter((v) => filtro === 'todos' || v.tom === filtro)
                .map((vinculo, indice) => {
                  return (
                    <li key={vinculo.id} className="min-w-0">
                      <button
                        type="button"
                        className={cn(
                          estilo.cartaoVinculo,
                          estilo[`tom-${vinculo.tom}`],
                          'group'
                        )}
                        onClick={() => abrirVinculo(vinculo)}
                      >
                        <Enfeite variante={indice % 3} />
                        <span className="flex items-start gap-3">
                          <Avatar vinculo={vinculo} />
                          <span className="min-w-0 flex-1 space-y-1.5 pr-6 pt-0.5 sm:pt-1">
                            <span className="block font-display text-xl font-semibold leading-tight text-foreground">
                              {vinculo.nome}
                            </span>
                            <span className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                              {JEITO_DO_VINCULO[vinculo.id].palavra}
                            </span>
                            <SeloDoTom tom={vinculo.tom} />
                          </span>
                        </span>
                        <span className={cn(estilo.texto, 'line-clamp-2')}>
                          Fala de {vinculo.tema}.
                        </span>
                        <Contagem vinculo={vinculo} />
                        <span className={estilo.verLeitura}>
                          Ver a leitura
                          <ArrowRight
                            className="size-3.5 transition group-hover:translate-x-0.5 motion-reduce:transition-none"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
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
          if (valor) return;
          setAberto(null);
          if (pedido && pedido !== 'todos') aoAtenderPedido?.();
        }}
      >
        <DialogContent
          className={cn('sm:max-w-2xl', identidade.theme, estilo.janela)}
        >
          {aberto ? (
            <div className="min-w-0 space-y-4">
              <div className="flex items-start gap-4 pr-6">
                <Avatar vinculo={aberto} grande />
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">
                    {JEITO_DO_VINCULO[aberto.id].palavra}
                  </p>
                  <DialogTitle className="text-3xl leading-tight">
                    {aberto.nome}
                  </DialogTitle>
                  <SeloDoTom tom={aberto.tom} />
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
                    vazio={
                      aberto.pesa === 'nao'
                        ? 'Você disse que este vínculo não pesa hoje, então a Lyra não destaca alertas. Se isso mudar, responda de novo em "Cuidar de você".'
                        : 'O mapa não mostra sinais tradicionais de atrito neste vínculo.'
                    }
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
                icone={Users}
                emoji="🔗"
                titulo="Cruzar o seu mapa com o desta pessoa"
                tom="representa"
              >
                <CruzamentoComParente key={aberto.id} vinculo={aberto.id} />
              </Secao>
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
