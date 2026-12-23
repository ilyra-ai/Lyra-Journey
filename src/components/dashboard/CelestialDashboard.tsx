'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  ChevronRight,
  CloudLightning,
  CloudRain,
  MoonStar,
  Orbit,
  RefreshCw,
  Star,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { PlanUpgradeNotice } from '@/components/subscription/PlanUpgradeNotice';
import { useAuth } from '@/context/AuthContext';
import { useProfile } from '@/hooks/use-profile';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { usePlanFeatureAccess } from '@/hooks/use-plan-feature-access';
import { useRotaLiberada } from '@/hooks/use-rota-liberada';
import { buscarJson } from '@/lib/http/transporte';
import { ouvirMapaAtualizado } from '@/lib/astrology/evento-do-mapa';
import { dataLocal } from '@/lib/astrology/tempo';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PesosDosVinculos } from '@/lib/lyra/vinculos-familiares';
import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { MapaOcidentalDoTitular } from '@/lib/astrology/tropical-do-perfil';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { cn } from '@/lib/utils';
import {
  leituraDoSignoOcidental,
  porQueDoisSignos,
  SIGNOS_OCIDENTAIS,
  type Signo,
} from '@/lib/lyra/conhecimento/signos-ocidentais';
import type { LeituraDeHoje as LeituraDoDiaDeHoje } from '@/lib/painel/leitura-de-hoje';
import {
  climaDoDia,
  ROTULO_DO_CLIMA,
  type ClimaDoDia,
} from '@/lib/painel/clima-do-dia';
import type {
  DiaDoPainel as Dia,
  LuaDaSemana as SemanaDaLua,
} from '@/lib/painel/lua-da-semana';
import { BotaoDaLyra } from './BotaoDaLyra';
import { CartaoAlmaGemea } from './CartaoAlmaGemea';
import { ConvitesDoDia } from './ConvitesDoDia';
import { CartaDoDia } from './CartaDoDia';
import { AvisoDeAmanha, LeituraDeHoje } from './LeituraDeHoje';
import { LinhaTemporal } from './LinhaTemporal';
import { MolduraCelestial, hospedeiroDaMoldura } from './MolduraCelestial';
import { PrevencaoCard } from './PrevencaoCard';
import { VinculosFamiliares } from './VinculosFamiliares';
import {
  PARAMETRO_DO_MAPA,
  PARAMETRO_DO_PARENTESCO,
  hrefDoMapa,
  lerAbaDoMapa,
  parentescoPedido,
} from './navegacao-do-painel';
import { resumoDoMapa, resumoDoOcidental } from './leitura-do-cartao';
import { arteDoSigno } from './signos';
import { arteDoTema } from './temas-do-dia';
import styles from './CelestialDashboard.module.css';
import { PLANO_DE_BASE } from '@/types/subscription';

const MapaCompleto = dynamic(
  () =>
    import('@/components/profile/MapaVedicoCard').then((m) => m.MapaVedicoCard),
  {
    loading: () => <p role="status">Carregando mapa completo…</p>,
  }
);
const MapaOcidental = dynamic(
  () => import('./MapaOcidental').then((m) => m.MapaOcidental),
  { loading: () => <p role="status">Desenhando o seu mapa…</p> }
);
/* Os mapas da pessoa vêm num pedaço só, depois do painel (tarefa 306). */
const esperaDoMapa = () => (
  <p role="status" className={styles.esperaDoMapa}>
    Desenhando o seu mapa…
  </p>
);
const MapaVedicoDaPessoa = dynamic(
  () => import('./MapasDaPessoa').then((m) => m.MapaVedicoDaPessoa),
  { loading: esperaDoMapa }
);
const MapaSamadhiDaPessoa = dynamic(
  () => import('./MapasDaPessoa').then((m) => m.MapaSamadhiDaPessoa),
  { loading: esperaDoMapa }
);
const MapaQuanticoDaPessoa = dynamic(
  () => import('./MapasDaPessoa').then((m) => m.MapaQuanticoDaPessoa),
  { loading: esperaDoMapa }
);
const MapaOcidentalDaPessoa = dynamic(
  () => import('./MapasDaPessoa').then((m) => m.MapaOcidentalDaPessoa),
  { loading: esperaDoMapa }
);
const TIPOS = [
  { id: 'vedico', nome: 'Védico', arte: ceu },
  { id: 'samadhi', nome: 'Lyra DM Samādhi', arte: lotus },
  { id: 'quantum', nome: 'Quântico', arte: esfera },
] as const;
// Ocidental vem primeiro, na mesma ordem do menu Mapas (tarefa 324), e o
// painel sempre abre nele (tarefa 354): a escolha de outra aba não é
// guardada entre aberturas.
const ABAS = [
  { id: 'ocidental', nome: 'Ocidental', arte: ceu },
  ...TIPOS,
] as const;
type Tipo = (typeof TIPOS)[number]['id'];
type Aba = (typeof ABAS)[number]['id'];
/** O painel do dia e o que a pessoa respondeu sobre cada vínculo. */
type Painel = Omit<PainelCelestial, 'sul' | 'diasAnteriores'> & {
  pesosDosVinculos?: PesosDosVinculos;
  leituraDeHoje?: LeituraDoDiaDeHoje | null;
  luaDaSemana?: SemanaDaLua | null;
};
const registrarErro = (erro: unknown) =>
  console.error('Falha ao carregar o painel celestial:', erro);
function resumo(leitura: LeituraDaLyra, tipo: Tipo) {
  if (tipo === 'vedico') return leitura.vedico.dasha ?? leitura.vedico.lua;
  return tipo === 'samadhi' ? leitura.samadhi.sintese : leitura.quantum.texto;
}
function formatarData(data: string, curta = false) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: curta ? 'short' : 'long',
    year: curta ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${data}T12:00:00Z`));
}
function diaDaSemana(data: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${data}T12:00:00Z`));
}
function ResumosDoDia({ dia }: { dia: Dia }) {
  return (
    <>
      {dia.erro ? <p role="alert">{dia.erro}</p> : null}
      {dia.dia ? (
        <p>
          <strong>Lua em {dia.dia.signoDaLua}</strong> · {dia.dia.tithi.nome} ·{' '}
          {dia.dia.tithi.paksha}. {dia.dia.pessoal?.tara.sentido}
        </p>
      ) : null}
      {dia.leitura ? (
        TIPOS.map((tipo) => (
          <section key={tipo.id}>
            <h3>{tipo.nome}</h3>
            <p>{resumo(dia.leitura!, tipo.id)}</p>
            {tipo.id === 'samadhi' ? (
              <p>{dia.leitura!.samadhi.celestial}</p>
            ) : null}
          </section>
        ))
      ) : (
        <p>
          Complete os dados de nascimento no perfil para os três mapas pessoais.
        </p>
      )}
    </>
  );
}

/**
 * Dia futuro na Linha temporal (tarefas 340 e 370): só o início (Lua e
 * sentido do dia) e, no lugar do resto, uma névoa com o convite para voltar
 * no dia. A névoa é só desenho: o texto completo do dia não vai para a tela
 * nem para o leitor de tela. A leitura completa é a de hoje.
 */
function PreviaDoDia({ dia }: { dia: Dia }) {
  return (
    <>
      {dia.dia ? (
        <p className={styles.superResumo}>
          <strong>Lua em {dia.dia.signoDaLua}</strong>
          {dia.dia.pessoal ? ` · ${dia.dia.pessoal.tara.sentido}.` : '.'}
        </p>
      ) : null}
      <div className={styles.nevoa}>
        <div className={styles.nevoaLinhas} aria-hidden="true">
          {LINHAS_DA_NEVOA.map((linha) => (
            <span key={linha} />
          ))}
        </div>
        <p className={styles.voltarNoDia}>
          <span aria-hidden="true">🌙✨</span>
          <span>
            <strong>Volte em {formatarData(dia.data)}</strong> para ler o seu
            dia completo. A leitura de hoje está sempre disponível por inteiro.
          </span>
        </p>
      </div>
    </>
  );
}
/** Faixas desenhadas sob a névoa (só enfeite, sem texto). */
const LINHAS_DA_NEVOA = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

const semAssinatura = () => () => undefined;
/** Tira um atalho do menu da URL sem recarregar (Next sincroniza a busca). */
function tirarDaUrl(parametro: string) {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(parametro)) return;
  url.searchParams.delete(parametro);
  window.history.replaceState(
    window.history.state,
    '',
    url.pathname + url.search + url.hash
  );
}
/** Só identificadores de planeta; qualquer outro valor é ignorado. */
const lerPontoDoLink = () => {
  const valor = new URLSearchParams(window.location.search).get('ponto');
  return valor && /^[a-z]{3,8}$/.test(valor) ? valor : null;
};

const ICONE_DO_CLIMA: Record<ClimaDoDia, LucideIcon> = {
  maravilhoso: Star,
  bom: Sun,
  ruim: CloudRain,
  pessimo: CloudLightning,
};
export function CelestialDashboard() {
  const { session } = useAuth();
  const { profile } = useProfile();
  const acesso = usePlanFeatureAccess('vedic_insights');
  const rotaLiberada = useRotaLiberada();
  const [versao, setVersao] = useState(0);
  const busca = useSearchParams();
  // "Mapas" no menu principal (tarefa 239) abre o painel na aba escolhida;
  // trocar de aba depois tira o atalho da URL.
  const abaPelaUrl = lerAbaDoMapa(busca.get(PARAMETRO_DO_MAPA));
  // A busca é um objeto novo a cada navegação. Trocar de aba ou fechar o mapa
  // guarda qual busca já foi atendida, porque tirar o atalho com
  // replaceState não atualiza `busca`; escolher de novo no menu reabre.
  const [buscaAtendida, setBuscaAtendida] = useState<URLSearchParams | null>(
    null
  );
  const atalhoDoMenu = buscaAtendida === busca ? null : abaPelaUrl;
  const [parentescoAtendido, setParentescoAtendido] =
    useState<URLSearchParams | null>(null);
  const parentescoPelaUrl =
    parentescoAtendido === busca
      ? null
      : parentescoPedido(busca.get(PARAMETRO_DO_PARENTESCO));
  // O convite "Seus vínculos" do topo abre a janela com todos os vínculos,
  // a mesma do botão Ver todos (tarefa 374).
  const [todosPeloConvite, setTodosPeloConvite] = useState(false);
  const [tipoEscolhido, setTipo] = useState<Aba>('ocidental');
  // Zodíaco do cartão Seu signo (tarefa 382): começa sempre no ocidental; o
  // clique no selo troca arte, texto e a leitura da janela.
  const [zodiaco, setZodiaco] = useState<'vedico' | 'ocidental'>('ocidental');
  const tipo = atalhoDoMenu ?? tipoEscolhido;
  const [modal, setModal] = useState<
    'mapa' | 'ocidental' | 'dia' | 'signo' | null
  >(null);
  const [diaSelecionado, setDiaSelecionado] = useState<Dia | null>(null);
  // Volta de uma pergunta sobre um ponto do mapa (tarefa 187): `/?ponto=sol`
  // abre o mapa completo com o planeta escolhido. Ao fechar, sai da URL.
  const pontoPeloLink = useSyncExternalStore(
    semAssinatura,
    lerPontoDoLink,
    () => null
  );
  const [pontoAtendido, setPontoAtendido] = useState(false);
  const ponto = pontoAtendido ? null : pontoPeloLink;
  // Escolher um mapa no menu "Mapas" abre o mapa completo daquele tipo (o
  // pedido do usuário): o ocidental na própria tela; os demais no mapa
  // completo, já na leitura do tipo escolhido.
  const modalPeloMenu = atalhoDoMenu
    ? atalhoDoMenu === 'ocidental'
      ? 'ocidental'
      : 'mapa'
    : null;
  const modalAberto = modal ?? (ponto ? 'mapa' : modalPeloMenu);
  const ler = useCallback(async (): Promise<Painel | null> => {
    const resposta = await buscarJson('/api/astrologia/painel', {
      cache: 'no-store',
    });
    if (!resposta.ok) throw new Error(resposta.falha.message);
    return resposta.corpo as Painel;
  }, []);
  const { data, loading, error, refresh } = useKeyedResource<Painel | null>(
    session && acesso.enabled ? `${session.user.id}:${versao}` : null,
    ler,
    registrarErro,
    null
  );
  const lerOcidental = useCallback(async () => {
    const resposta = await buscarJson('/api/astrologia/ocidental', {
      cache: 'no-store',
    });
    if (!resposta.ok) throw new Error(resposta.falha.message);
    return resposta.corpo as MapaOcidentalDoTitular;
  }, []);
  const ocidental = useKeyedResource<MapaOcidentalDoTitular | null>(
    session && acesso.enabled && tipo === 'ocidental'
      ? `${session.user.id}:${versao}`
      : null,
    lerOcidental,
    registrarErro,
    null
  );
  useEffect(() => ouvirMapaAtualizado(() => setVersao((v) => v + 1)), []);
  const temPainel = Boolean(data);
  useEffect(() => {
    if (!abaPelaUrl || !temPainel) return;
    document
      .getElementById('titulo-meus-mapas')
      ?.closest('section')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [abaPelaUrl, temPainel]);
  useEffect(() => {
    if (!parentescoPelaUrl || !temPainel) return;
    document
      .getElementById('titulo-vinculos')
      ?.closest('section')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [parentescoPelaUrl, temPainel]);
  useEffect(() => {
    if (!data?.fuso || !data.hoje) return;
    const conferir = () => {
      if (dataLocal(new Date(), data.fuso!) !== data.hoje)
        setVersao((v) => v + 1);
    };
    const intervalo = window.setInterval(conferir, 60_000);
    window.addEventListener('focus', conferir);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', conferir);
    };
  }, [data?.fuso, data?.hoje]);
  const abrirDia = (dia: Dia) => {
    setDiaSelecionado(dia);
    setModal('dia');
  };
  const hoje = data?.dias[0];
  const dia = diaSelecionado ?? hoje;
  const diaFuturo = Boolean(dia && data?.hoje && dia.data > data.hoje);
  // Alma Gêmea liberada no plano (tarefa 375) para o convite do topo; o
  // cartão ao lado de Seu signo aparece para todos (a página explica o plano).
  const almaGemea = rotaLiberada('/conexoes');
  const sol = data?.mapa?.planetas.find((planeta) => planeta.graha === 'sol');
  const solOcidental = data?.mapa?.solOcidental ?? null;
  const noOcidental = zodiaco === 'ocidental' && solOcidental !== null;
  const signoAtivo = noOcidental ? solOcidental.signo : sol?.signo;
  const imagemSigno = signoAtivo ? arteDoSigno(signoAtivo) : null;
  const doisSignos =
    solOcidental && sol
      ? porQueDoisSignos(solOcidental.signo, sol.signo)
      : null;
  const leituraOcidental = noOcidental
    ? leituraDoSignoOcidental(solOcidental.signo as Signo)
    : null;
  // O tema acompanha a troca de clima da Lua durante o dia (tarefa 258).
  const temaDeHoje = data?.leituraDeHoje?.tema ?? hoje?.dia?.pessoal?.tara.tema;
  const climaDeHoje = hoje?.dia?.pessoal ? climaDoDia(hoje.dia.pessoal) : null;
  const IconeDoClima = climaDeHoje ? ICONE_DO_CLIMA[climaDeHoje] : MoonStar;
  const arteDeHoje = arteDoTema(temaDeHoje);
  const nome = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(' ');
  const aba = ABAS.find((item) => item.id === tipo)!;
  // No celular e no tablet o signo abre a página (tarefa 280). Muda o lugar
  // no documento, e não só no CSS, para a leitura em voz alta seguir a tela.
  const cartaoDoSigno = (
    <section
      className={cn(styles.card, styles.signCard, hospedeiroDaMoldura)}
      aria-labelledby="titulo-signo"
    >
      {/* Desenho do anexo da tarefa 318: moldura dourada, título com estrela,
          signo e texto à direita do divisor. */}
      <MolduraCelestial />
      <h2 id="titulo-signo" className={styles.signTitle}>
        Seu signo{' '}
        <span className={styles.signStar} aria-hidden="true">
          ✦
        </span>
      </h2>
      {sol && imagemSigno ? (
        <div className={styles.signBody}>
          <Image
            src={imagemSigno}
            key={signoAtivo}
            alt={`Representação de ${signoAtivo}`}
            className={styles.signArt}
            sizes="(max-width: 699px) 38vw, 240px"
          />
          <span className={styles.signDivider} aria-hidden="true">
            <span>✦</span>
          </span>
          <div className={styles.signCopy}>
            {/* Ocidental (tropical) e védico (sideral) juntos (tarefa 381);
                cada selo escolhe a leitura mostrada (tarefa 382). */}
            <h3 className="sr-only">
              Seu signo {noOcidental ? 'ocidental' : 'védico'}: {signoAtivo}
            </h3>
            <div
              className={styles.signosDuplos}
              role="group"
              aria-label="Escolha o zodíaco"
            >
              {[
                ...(solOcidental
                  ? [
                      {
                        id: 'ocidental' as const,
                        tipo: 'Ocidental',
                        signo: solOcidental.signo,
                      },
                    ]
                  : []),
                { id: 'vedico' as const, tipo: 'Védico', signo: sol.signo },
              ].map(({ id, tipo, signo }) => (
                <button
                  key={id}
                  type="button"
                  className={styles.signoDoTipo}
                  aria-pressed={(noOcidental ? 'ocidental' : 'vedico') === id}
                  onClick={() => setZodiaco(id)}
                >
                  <span className={styles.signGlyph} aria-hidden="true">
                    {`${SIGNOS_OCIDENTAIS[signo as Signo]?.simbolo ?? ''}\uFE0E`}
                  </span>
                  <span>
                    {signo}
                    <small>{tipo}</small>
                  </span>
                </button>
              ))}
            </div>
            {doisSignos ? (
              <p className={styles.doisSignos}>
                <span aria-hidden="true">💫</span> Ocidental e védico contam o
                zodíaco de pontos diferentes, por isso os signos mudam.
              </p>
            ) : null}
            <p className={styles.excerpt} aria-live="polite">
              {leituraOcidental
                ? `${leituraOcidental.resumo} ${leituraOcidental.natureza}`
                : `${data?.leitura?.vedico.sol ?? ''} ${
                    hoje?.dia?.pessoal
                      ? `Hoje: ${hoje.dia.pessoal.tara.conselho}.`
                      : ''
                  }`}
            </p>
            <button
              type="button"
              className={cn(styles.primaryButton, styles.signButton)}
              onClick={() => setModal('signo')}
            >
              Ver leitura do signo <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <p>Seu signo será exibido após completar os dados de nascimento.</p>
      )}
    </section>
  );
  return (
    <div className={styles.panel}>
      <section
        className={styles.intro}
        aria-labelledby="titulo-painel-celestial"
      >
        <p className={styles.eyebrow}>SEU ESPAÇO iLyra</p>
        <div className={styles.headingRow}>
          <h2 id="titulo-painel-celestial">Um novo olhar para o seu dia.</h2>
          {data?.hoje ? (
            // Tarefa 369: selo dourado com o dia da semana em cima da data.
            <time dateTime={data.hoje} className={styles.dataDeHoje}>
              {/* Tarefa 377: traço dourado como os ícones do site, no lugar
                  do emoji de calendário, que destoava da identidade. */}
              {/* Tarefa 381: o ícone conta o clima do dia da pessoa (estrela,
                  sol, chuva ou tempestade), da mesma análise do "Hoje é dia
                  de…"; sem mapa natal fica a Lua, sem inventar. */}
              <span
                className={styles.dataIcone}
                data-clima={climaDeHoje ?? undefined}
                role="img"
                aria-label={
                  climaDeHoje ? ROTULO_DO_CLIMA[climaDeHoje] : 'Lua de hoje'
                }
                title={climaDeHoje ? ROTULO_DO_CLIMA[climaDeHoje] : undefined}
              >
                <IconeDoClima strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className={styles.dataTexto}>
                <small>{diaDaSemana(data.hoje)}</small>
                {formatarData(data.hoje)}
              </span>
            </time>
          ) : null}
        </div>
      </section>
      {acesso.loading || loading ? (
        <div className={cn(styles.card, styles.state)} role="status">
          Calculando suas leituras pessoais…
        </div>
      ) : !acesso.enabled ? (
        <PlanUpgradeNotice
          currentPlanKey={acesso.subscription?.plan.key ?? PLANO_DE_BASE}
          title="Seus mapas pessoais"
          description="Conheça os planos que incluem as leituras dos seus mapas."
        />
      ) : error ? (
        <div className={cn(styles.card, styles.state)} role="alert">
          <p>
            {error instanceof Error
              ? error.message
              : 'Não foi possível carregar suas leituras.'}
          </p>
          <button
            className={styles.outlineButton}
            type="button"
            onClick={() => void refresh()}
          >
            <RefreshCw aria-hidden="true" />
            Tentar novamente
          </button>
        </div>
      ) : data ? (
        <>
          {!data.mapa ? (
            <div className={cn(styles.card, styles.state)}>
              <p>
                Seu mapa começa com seus dados de nascimento. Complete{' '}
                {data.faltando.join(', ')} no perfil.
              </p>
              <Link href="/profile" className={styles.primaryButton}>
                Completar meu perfil <ChevronRight aria-hidden="true" />
              </Link>
            </div>
          ) : null}
          {hoje ? (
            // Convites do dia no lugar de Lua de hoje, período e destaque
            // (tarefa 345); aparecem também no celular (tarefa 366).
            <div className={styles.highlights}>
              <ConvitesDoDia
                data={data.leituraDeHoje?.data ?? hoje.data}
                almaGemea={almaGemea}
                futuro={rotaLiberada('/futuros')}
                arteDoDia={arteDeHoje}
                onVinculos={() => setTodosPeloConvite(true)}
                onDia={() => abrirDia(hoje)}
              />
            </div>
          ) : null}
          {/* Seu signo, Alma Gêmea e Carta do dia na mesma linha (tarefas
              323, 336 e 375). No tablet e no celular o signo ocupa a linha
              e a Alma Gêmea e a Carta do dia ficam lado a lado. */}
          <div
            className={cn(
              styles.signoECarta,
              !data.leituraDeHoje && styles.semCarta
            )}
          >
            {cartaoDoSigno}
            {hoje ? (
              <CartaoAlmaGemea
                data={data.leituraDeHoje?.data ?? hoje.data}
                className={styles.almaAoLado}
                moldura="completa"
              />
            ) : null}
            {data.leituraDeHoje ? (
              <CartaDoDia
                data={data.leituraDeHoje.data}
                className={styles.cartaAoLado}
                moldura="completa"
                compacta
              />
            ) : null}
          </div>
          {/* Meu mapa védico e Seus vínculos logo abaixo da Carta do dia
              (tarefa 376); a leitura de hoje vem depois deles. */}
          <div className={styles.mainGrid}>
            <section
              className={cn(styles.card, styles.mapCard, hospedeiroDaMoldura)}
              aria-labelledby="titulo-meus-mapas"
            >
              {/* Moldura em três níveis (tarefa 332): completa nos destaques
                  (Seu signo, Alma Gêmea, Carta do dia), filete nos cartões
                  importantes e borda simples na lista de prevenção. */}
              <MolduraCelestial nivel="filete" />
              <Tabs
                className={styles.mapLayout}
                value={tipo}
                activationMode="manual"
                onValueChange={(valor) => {
                  setTipo(valor as Aba);
                  setBuscaAtendida(busca);
                  tirarDaUrl(PARAMETRO_DO_MAPA);
                }}
              >
                <div className={styles.mapHeading}>
                  <h2 id="titulo-meus-mapas">
                    {tipo === 'vedico'
                      ? 'Meu mapa védico'
                      : tipo === 'samadhi'
                        ? 'Meu mapa Lyra DM Samādhi'
                        : tipo === 'ocidental'
                          ? 'Meu mapa ocidental'
                          : 'Meu mapa Quântico'}
                  </h2>
                  <p className={styles.subtitle}>
                    Seu céu de nascimento, novas perspectivas.
                  </p>
                </div>
                <TabsList className={styles.tabs} aria-label="Tipo de mapa">
                  {ABAS.map((item) => (
                    <TabsTrigger value={item.id} key={item.id}>
                      {item.nome}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <div className={styles.mapArt}>
                  {tipo === 'ocidental' && ocidental.loading ? (
                    esperaDoMapa()
                  ) : tipo === 'ocidental' && ocidental.data?.mapa ? (
                    <MapaOcidentalDaPessoa
                      mapa={ocidental.data.mapa}
                      horaEstimada={ocidental.data.horaEstimada}
                    />
                  ) : tipo === 'vedico' && data.mapa ? (
                    <MapaVedicoDaPessoa
                      mapa={data.mapa}
                      externos={data.externos}
                    />
                  ) : tipo === 'samadhi' && data.mapa && data.leitura ? (
                    <MapaSamadhiDaPessoa
                      mapa={data.mapa}
                      samadhi={data.leitura.samadhi}
                    />
                  ) : tipo === 'quantum' && data.mapa ? (
                    <MapaQuanticoDaPessoa mapa={data.mapa} />
                  ) : (
                    <Image
                      src={aba.arte}
                      alt={`Ilustração da perspectiva ${aba.nome}; o seu mapa aparece aqui quando puder ser calculado`}
                      sizes="(max-width: 699px) 90vw, (max-width: 1199px) 45vw, 430px"
                      priority
                    />
                  )}
                </div>
                <div className={styles.reading}>
                  {TIPOS.map((item) => (
                    <TabsContent
                      key={item.id}
                      value={item.id}
                      className={styles.summary}
                    >
                      <p className={styles.readingLabel}>
                        {item.nome} · em resumo
                      </p>
                      {data.leitura ? (
                        resumoDoMapa(data.leitura, item.id).map((paragrafo) => (
                          <p key={paragrafo}>{paragrafo}</p>
                        ))
                      ) : (
                        <p>Complete seu perfil para calcular esta leitura.</p>
                      )}
                    </TabsContent>
                  ))}
                  <TabsContent value="ocidental" className={styles.summary}>
                    <p className={styles.readingLabel}>Ocidental · em resumo</p>
                    {ocidental.loading ? (
                      <p role="status">Calculando sua leitura ocidental…</p>
                    ) : ocidental.error instanceof Error ? (
                      <p role="alert">{ocidental.error.message}</p>
                    ) : ocidental.data?.leitura ? (
                      resumoDoOcidental(ocidental.data.leitura).map(
                        (paragrafo) => <p key={paragrafo}>{paragrafo}</p>
                      )
                    ) : (
                      <p>Informe sua data de nascimento no perfil.</p>
                    )}
                  </TabsContent>
                  {(tipo === 'ocidental' ? ocidental.data?.mapa : data.mapa) ? (
                    // Cada mapa tem a própria página (tarefa 309).
                    <Link
                      className={styles.primaryButton}
                      href={hrefDoMapa(tipo)}
                    >
                      <Orbit aria-hidden="true" /> Saber mais
                      <span className="sr-only"> sobre este mapa</span>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  ) : tipo === 'ocidental' && ocidental.error ? (
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => void ocidental.refresh()}
                    >
                      <RefreshCw aria-hidden="true" /> Tentar novamente
                    </button>
                  ) : tipo === 'ocidental' && ocidental.loading ? null : (
                    <Link className={styles.primaryButton} href="/profile">
                      Completar meu perfil
                    </Link>
                  )}
                </div>
              </Tabs>
            </section>
            {/* Os vínculos ocupam a coluna toda; a conversa com a Lyra virou
                o botão flutuante do canto (tarefa 240). */}
            <div className={styles.ladoDoMapa}>
              <VinculosFamiliares
                dados={data.leitura?.vinculos ?? null}
                pesos={data.pesosDosVinculos}
                className={styles.card}
                moldura="filete"
                pedido={todosPeloConvite ? 'todos' : parentescoPelaUrl}
                aoAtenderPedido={() => {
                  setTodosPeloConvite(false);
                  setParentescoAtendido(busca);
                  tirarDaUrl(PARAMETRO_DO_PARENTESCO);
                }}
              />
            </div>
          </div>
          {data.leituraDeHoje ? (
            <LeituraDeHoje leitura={data.leituraDeHoje} />
          ) : null}
          {/* Tarefa 333: o aviso de amanhã vem logo acima da Lua da semana,
              que desde a tarefa 334 faz parte da Linha temporal. */}
          {data.leituraDeHoje?.amanha ? (
            <AvisoDeAmanha amanha={data.leituraDeHoje.amanha} />
          ) : null}
          {data.dias.length > 1 ? (
            <section
              className={cn(
                styles.card,
                styles.timelineCard,
                styles.linhaTemporal,
                hospedeiroDaMoldura
              )}
              aria-labelledby="titulo-linha-temporal"
            >
              <MolduraCelestial nivel="filete" />
              <LinhaTemporal
                tituloId="titulo-linha-temporal"
                dias={data.dias}
                temaDeHoje={temaDeHoje}
                sul={data.luaDaSemana?.sul}
                onAbrir={abrirDia}
              />
            </section>
          ) : null}
          <PrevencaoCard
            className={cn(styles.card, 'mt-6')}
            moldura="simples"
          />
          <BotaoDaLyra />
          <div className={styles.footer}>iLyra</div>
        </>
      ) : null}
      <Dialog
        open={modalAberto !== null}
        onOpenChange={(aberto) => {
          if (aberto) return;
          // Fechar o mapa aberto pelo menu mantém a aba escolhida no painel
          // e tira o atalho da URL (escolher de novo no menu reabre).
          if (atalhoDoMenu) {
            setTipo(atalhoDoMenu);
            setBuscaAtendida(busca);
            tirarDaUrl(PARAMETRO_DO_MAPA);
          }
          // Lido da URL agora: a escolha de planeta no Astrolábio grava
          // `?ponto=` sem passar por este componente (tarefa 181).
          const url = new URL(window.location.href);
          if (url.searchParams.has('ponto')) {
            url.searchParams.delete('ponto');
            window.history.replaceState(
              window.history.state,
              '',
              url.pathname + url.search + url.hash
            );
            setPontoAtendido(true);
          }
          setModal(null);
        }}
      >
        <DialogContent className={cn(identidade.theme, styles.dialog)}>
          <DialogTitle>
            {modalAberto === 'ocidental'
              ? 'Seu mapa ocidental'
              : modalAberto === 'mapa'
                ? 'Seus mapas pessoais'
                : modalAberto === 'signo'
                  ? `${signoAtivo ?? 'Signo'} ${noOcidental ? 'ocidental' : 'védico'} · ${nome}`
                  : diaFuturo
                    ? `Prévia do dia · ${dia ? formatarData(dia.data) : ''}`
                    : `Leitura do dia · ${dia ? formatarData(dia.data) : ''}`}
          </DialogTitle>
          <DialogDescription>
            {modalAberto === 'dia'
              ? diaFuturo
                ? 'Um super resumo do dia. A leitura completa abre no próprio dia.'
                : 'Três perspectivas do seu mapa e o contexto calculado para a data selecionada.'
              : modalAberto === 'ocidental'
                ? `O céu do dia em que você nasceu.${
                    ocidental.data?.mapa && 'planetas' in ocidental.data.mapa
                      ? ' Toque na roda para entender cada parte.'
                      : ''
                  }`
                : 'Leituras pessoais calculadas com seus dados. Imagens ilustrativas; interpretações simbólicas para reflexão.'}
          </DialogDescription>
          {modalAberto === 'ocidental' ? (
            ocidental.data?.mapa ? (
              <MapaOcidental {...ocidental.data} />
            ) : (
              <p role="status">
                {ocidental.loading
                  ? 'Atualizando a leitura ocidental…'
                  : 'A leitura ocidental não está disponível no momento.'}
              </p>
            )
          ) : modalAberto === 'mapa' ? (
            <MapaCompleto
              pontoInicial={ponto}
              sincronizarUrl
              leituraInicial={
                tipo === 'samadhi' || tipo === 'quantum' ? tipo : 'vedico'
              }
            />
          ) : modalAberto === 'signo' ? (
            <section>
              {imagemSigno ? (
                <Image
                  src={imagemSigno}
                  alt={`Representação de ${signoAtivo}`}
                  width={220}
                  height={220}
                />
              ) : null}
              {doisSignos ? (
                <p className={styles.doisSignos}>
                  <span aria-hidden="true">💫</span> {doisSignos}
                </p>
              ) : null}
              {leituraOcidental ? (
                <>
                  <h3>Sol tropical em {signoAtivo}</h3>
                  <p>{leituraOcidental.resumo}</p>
                  <p>{leituraOcidental.natureza}</p>
                  <p>{leituraOcidental.forcas}</p>
                  <p>{leituraOcidental.atencao}</p>
                  <p>
                    <strong>Para refletir:</strong> {leituraOcidental.pergunta}
                  </p>
                </>
              ) : (
                <>
                  <h3>Sol sideral em {sol?.signo}</h3>
                  <p>{data?.leitura?.vedico.sol}</p>
                  <p>{data?.leitura?.vedico.lua}</p>
                  {hoje?.dia?.pessoal ? (
                    <p>
                      <strong>Contexto de hoje:</strong>{' '}
                      {hoje.dia.pessoal.tara.sentido}
                    </p>
                  ) : null}
                  {hoje?.dia?.pessoal ? (
                    <p>
                      <strong>Para viver o dia:</strong>{' '}
                      {hoje.dia.pessoal.tara.conselho}. A Lua de hoje está em{' '}
                      {hoje.dia.signoDaLua}, na casa{' '}
                      {hoje.dia.pessoal.chandra.casa} a partir da sua Lua natal.
                      {hoje.dia.pessoal.chandra.chandrashtama
                        ? ' Esse trânsito pede mais cautela e espaço para rever suas escolhas.'
                        : ''}
                    </p>
                  ) : null}
                  {data?.leitura?.vedico.dasha ? (
                    <p>
                      <strong>Seu momento pessoal:</strong>{' '}
                      {data.leitura.vedico.dasha}
                    </p>
                  ) : null}
                </>
              )}
            </section>
          ) : dia ? (
            diaFuturo ? (
              <PreviaDoDia dia={dia} />
            ) : (
              <ResumosDoDia dia={dia} />
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
