'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  ChevronRight,
  RefreshCw,
  MousePointerClick,
  Orbit,
} from 'lucide-react';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lua from '@/assets/celestial/lua-transparente.png';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { PlanUpgradeNotice } from '@/components/subscription/PlanUpgradeNotice';
import { useTelaMenor } from '@/hooks/use-recursos-do-navegador';
import { useAuth } from '@/context/AuthContext';
import { useProfile } from '@/hooks/use-profile';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { faseDaLua } from '@/lib/astrology/fase-da-lua';
import { usePlanFeatureAccess } from '@/hooks/use-plan-feature-access';
import { buscarJson } from '@/lib/http/transporte';
import { ouvirMapaAtualizado } from '@/lib/astrology/evento-do-mapa';
import { dataLocal } from '@/lib/astrology/tempo';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import type { PesosDosVinculos } from '@/lib/lyra/vinculos-familiares';
import type { LeituraDaLyra } from '@/lib/lyra/leitura-do-mapa';
import type { LeituraTropical } from '@/lib/lyra/leitura-tropical';
import identidade from '@/components/public/CelestialIdentity.module.css';
import { cn } from '@/lib/utils';
import type { LeituraDeHoje as LeituraDoDiaDeHoje } from '@/lib/painel/leitura-de-hoje';
import { BotaoDaLyra } from './BotaoDaLyra';
import { LeituraDeHoje } from './LeituraDeHoje';
import { PrevencaoCard } from './PrevencaoCard';
import { VinculosFamiliares } from './VinculosFamiliares';
import {
  PARAMETRO_DO_MAPA,
  PARAMETRO_DO_PARENTESCO,
  lerAbaDoMapa,
  parentescoPedido,
} from './navegacao-do-painel';
import { paragrafosDoMapa, paragrafosDoOcidental } from './leitura-do-cartao';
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
const TIPOS = [
  { id: 'vedico', nome: 'Védico', arte: ceu },
  { id: 'samadhi', nome: 'Lyra DM Samādhi', arte: lotus },
  { id: 'quantum', nome: 'Quântico', arte: esfera },
] as const;
const ABAS = [
  ...TIPOS,
  { id: 'ocidental', nome: 'Ocidental', arte: ceu },
] as const;
type Tipo = (typeof TIPOS)[number]['id'];
type Aba = (typeof ABAS)[number]['id'];
type Dia = PainelCelestial['dias'][number];
/** O painel do dia e o que a pessoa respondeu sobre cada vínculo. */
type Painel = PainelCelestial & {
  pesosDosVinculos?: PesosDosVinculos;
  leituraDeHoje?: LeituraDoDiaDeHoje | null;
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
function arteDoDia(dia: Dia) {
  return arteDoTema(dia.dia?.pessoal?.tara.tema);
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

export function CelestialDashboard() {
  const telaMenor = useTelaMenor();
  const { session } = useAuth();
  const { profile } = useProfile();
  const acesso = usePlanFeatureAccess('vedic_insights');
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
  const [tipoEscolhido, setTipo] = useState<Aba>('vedico');
  const tipo = atalhoDoMenu ?? tipoEscolhido;
  const [modal, setModal] = useState<
    'mapa' | 'ocidental' | 'dia' | 'signo' | null
  >(null);
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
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
    return (resposta.corpo as { leitura: LeituraTropical | null }).leitura;
  }, []);
  const ocidental = useKeyedResource<LeituraTropical | null>(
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
    setDiaSelecionado(dia.data);
    setModal('dia');
  };
  const hoje = data?.dias[0];
  const dia = data?.dias.find((item) => item.data === diaSelecionado) ?? hoje;
  const sol = data?.mapa?.planetas.find((planeta) => planeta.graha === 'sol');
  const imagemSigno = sol ? arteDoSigno(sol.signo) : null;
  // O tema acompanha a troca de clima da Lua durante o dia (tarefa 258).
  const temaDeHoje = data?.leituraDeHoje?.tema ?? hoje?.dia?.pessoal?.tara.tema;
  const arteDeHoje = arteDoTema(temaDeHoje);
  const nome = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(' ');
  const aba = ABAS.find((item) => item.id === tipo)!;
  // No celular e no tablet o signo abre a página (tarefa 280). Muda o lugar
  // no documento, e não só no CSS, para a leitura em voz alta seguir a tela.
  const cartaoDoSigno = (
    <section
      className={cn(styles.card, styles.signCard, telaMenor && 'mb-4')}
      aria-labelledby="titulo-signo"
    >
      <h2 id="titulo-signo">Seu signo</h2>
      {sol && imagemSigno ? (
        <div className={styles.signBody}>
          <Image
            src={imagemSigno}
            alt={`Representação de ${sol.signo}`}
            className={styles.signArt}
            sizes="(max-width: 699px) 38vw, 240px"
          />
          <div className={styles.signCopy}>
            <h3>{sol.signo} · hoje</h3>
            <p className={styles.excerpt}>
              {data?.leitura?.vedico.sol}{' '}
              {hoje?.dia?.pessoal
                ? `Hoje: ${hoje.dia.pessoal.tara.conselho}.`
                : ''}
            </p>
            <button
              type="button"
              className={styles.textLink}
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
            <time dateTime={data.hoje}>{formatarData(data.hoje)}</time>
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
            <div className={styles.highlights}>
              <button
                type="button"
                className={cn(styles.card, styles.highlight)}
                onClick={() => abrirDia(hoje)}
              >
                <Image src={lua} alt="" sizes="100px" />
                <span>
                  <strong>Lua de hoje</strong>
                  <small>
                    {hoje.dia
                      ? `${faseDaLua(hoje.dia.tithi)} · em ${hoje.dia.signoDaLua}`
                      : 'Consultar leitura do dia'}
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
              <button
                type="button"
                className={cn(styles.card, styles.highlight)}
                onClick={() => setModal('mapa')}
              >
                <Image src={ceu} alt="" sizes="100px" />
                <span>
                  <strong>Seu período atual</strong>
                  <small>
                    {data.mapa?.dasha
                      ? `${data.mapa.dasha.mahadasha.nome} / ${data.mapa.dasha.antardasha.nome}`
                      : 'Hora de nascimento necessária'}
                    <br />
                    Dasha e subperíodo
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
              <button
                type="button"
                className={cn(styles.card, styles.highlight)}
                onClick={() => abrirDia(hoje)}
              >
                {arteDeHoje ? (
                  <Image src={arteDeHoje} alt="" sizes="100px" />
                ) : null}
                <span>
                  <strong>Destaque do dia</strong>
                  <small>
                    {temaDeHoje ?? hoje.dia?.yoga.nome ?? 'Consultar seu dia'}
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {data.leituraDeHoje ? (
            <LeituraDeHoje leitura={data.leituraDeHoje} />
          ) : null}
          {telaMenor ? cartaoDoSigno : null}
          <div className={styles.mainGrid}>
            <section
              className={cn(styles.card, styles.mapCard)}
              aria-labelledby="titulo-meus-mapas"
            >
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
                <Image
                  src={aba.arte}
                  alt={`Ilustração da perspectiva ${aba.nome}`}
                  className={styles.mapArt}
                  sizes="(max-width: 699px) 90vw, (max-width: 1199px) 45vw, 430px"
                  priority
                />
                <div className={styles.reading}>
                  {TIPOS.map((item) => (
                    <TabsContent
                      key={item.id}
                      value={item.id}
                      className={styles.summary}
                    >
                      <p className={styles.readingLabel}>
                        {item.nome} · sua leitura
                      </p>
                      {data.leitura ? (
                        paragrafosDoMapa(data.leitura, item.id).map(
                          (paragrafo) => <p key={paragrafo}>{paragrafo}</p>
                        )
                      ) : (
                        <p>Complete seu perfil para calcular esta leitura.</p>
                      )}
                    </TabsContent>
                  ))}
                  <TabsContent value="ocidental" className={styles.summary}>
                    <p className={styles.readingLabel}>
                      Ocidental · zodíaco tropical
                    </p>
                    {ocidental.loading ? (
                      <p role="status">Calculando sua leitura ocidental…</p>
                    ) : ocidental.error instanceof Error ? (
                      <p role="alert">{ocidental.error.message}</p>
                    ) : ocidental.data ? (
                      paragrafosDoOcidental(ocidental.data).map((paragrafo) => (
                        <p key={paragrafo}>{paragrafo}</p>
                      ))
                    ) : (
                      <p>Informe sua data de nascimento no perfil.</p>
                    )}
                  </TabsContent>
                  {(tipo === 'ocidental' ? ocidental.data : data.mapa) ? (
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() =>
                        setModal(tipo === 'ocidental' ? 'ocidental' : 'mapa')
                      }
                    >
                      <Orbit aria-hidden="true" /> Explorar meu mapa{' '}
                      <ChevronRight aria-hidden="true" />
                    </button>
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
                pedido={parentescoPelaUrl}
                aoAtenderPedido={() => {
                  setParentescoAtendido(busca);
                  tirarDaUrl(PARAMETRO_DO_PARENTESCO);
                }}
              />
            </div>
          </div>
          <div className={styles.bottomGrid}>
            {telaMenor ? null : cartaoDoSigno}
            <section
              className={cn(styles.card, styles.timelineCard)}
              aria-labelledby="titulo-linha-temporal"
            >
              <div className={styles.timelineHeading}>
                <h2 id="titulo-linha-temporal">
                  Linha temporal <span>- Seu mapa nos próximos 7 dias</span>
                </h2>
                <span className={styles.dateHint}>
                  <MousePointerClick aria-hidden="true" /> Clique na data
                </span>
              </div>
              {data.dias.length ? (
                <div className={styles.timeline}>
                  <svg
                    className={styles.timelineWave}
                    viewBox="0 0 600 32"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 16 C25 0 75 0 100 16 S175 32 200 16 S275 0 300 16 S375 32 400 16 S475 0 500 16 S575 32 600 16"
                      fill="none"
                      stroke="currentColor"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  {data.dias.map((item, indice) => {
                    const arte = indice === 0 ? arteDeHoje : arteDoDia(item);
                    const tema =
                      indice === 0 ? temaDeHoje : item.dia?.pessoal?.tara.tema;
                    return (
                      <button
                        type="button"
                        key={item.data}
                        className={styles.day}
                        onClick={() => abrirDia(item)}
                        aria-label={`Abrir resumo dos três mapas de ${formatarData(item.data)}`}
                      >
                        {arte ? (
                          <Image src={arte} alt="" sizes="90px" />
                        ) : (
                          <span
                            className={styles.dayWithoutArt}
                            aria-hidden="true"
                          />
                        )}
                        <span className={styles.dayLabel}>
                          {tema ?? item.dia?.yoga.nome ?? 'Leitura do dia'}
                        </span>
                        <span className={styles.dayDot} aria-hidden="true" />
                        <time dateTime={item.data}>
                          {indice === 0 ? 'Hoje · ' : ''}
                          {formatarData(item.data, true)}
                        </time>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p>
                  Informe sua cidade no perfil para calcular os próximos dias.
                </p>
              )}
            </section>
          </div>
          <PrevencaoCard className={cn(styles.card, 'mt-6')} />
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
              ? 'Mapa astrológico tradicional ocidental'
              : modalAberto === 'mapa'
                ? 'Seus mapas pessoais'
                : modalAberto === 'signo'
                  ? `${sol?.signo ?? 'Signo'} · ${nome}`
                  : `Linha temporal · ${dia ? formatarData(dia.data) : ''}`}
          </DialogTitle>
          <DialogDescription>
            {modalAberto === 'dia'
              ? 'Três perspectivas do seu mapa e o contexto calculado para a data selecionada.'
              : 'Leituras pessoais calculadas com seus dados. Imagens ilustrativas; interpretações simbólicas para reflexão.'}
          </DialogDescription>
          {modalAberto === 'ocidental' ? (
            ocidental.data ? (
              <section>
                <h3>Zodíaco tropical</h3>
                <p>{ocidental.data.resumo}</p>
                {ocidental.data.ascendente ? (
                  <p>{ocidental.data.ascendente}</p>
                ) : null}
                {ocidental.data.planetas
                  .filter(({ planeta }) => planeta !== 'sol')
                  .map(({ planeta, texto }) => (
                    <p key={planeta}>{texto}</p>
                  ))}
                {ocidental.data.aspectos.map((aspecto) => (
                  <p key={aspecto}>{aspecto}</p>
                ))}
                {ocidental.data.limites.map((limite) => (
                  <p key={limite}>{limite}</p>
                ))}
              </section>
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
                  alt={`Representação de ${sol?.signo}`}
                  width={220}
                  height={220}
                />
              ) : null}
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
                  {hoje.dia.signoDaLua}, na casa {hoje.dia.pessoal.chandra.casa}{' '}
                  a partir da sua Lua natal.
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
            </section>
          ) : dia ? (
            <ResumosDoDia dia={dia} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
