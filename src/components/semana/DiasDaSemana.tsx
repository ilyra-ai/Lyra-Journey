'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, MessageCircle, Sparkles } from 'lucide-react';

import { arteDoTema } from '@/components/dashboard/temas-do-dia';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  formatarSono,
  praticaDoDia,
  type DiaDaSemana,
} from '@/lib/semana/analise';
import type { CeuDoDia } from '@/lib/semana/leitura';
import type { SemanaDaPessoa } from '@/lib/semana/servico';
import { cn } from '@/lib/utils';

import { dataCurta } from './GraficoDaSemana';
import styles from './Semana.module.css';

const DIA_CURTO = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  timeZone: 'UTC',
});
const DIA_LONGO = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

function comMaiuscula(texto: string) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function formatar(formato: Intl.DateTimeFormat, data: string) {
  return comMaiuscula(
    formato.format(new Date(`${data}T12:00:00Z`)).replace('.', '')
  );
}

/** O conselho do motor vem em minúscula e sem ponto final. */
function comoFrase(texto: string) {
  return `${comMaiuscula(texto).replace(/[.]$/, '')}.`;
}

function tomDoDia(dia: CeuDoDia) {
  if (!dia.paraVoce) return null;
  if (dia.paraVoce.pontoSensivel)
    return { rotulo: 'Prudência', classe: styles.cautela };
  return {
    favoravel: { rotulo: 'Favorável', classe: styles.favoravel },
    neutro: { rotulo: 'Neutro', classe: '' },
    desfavoravel: { rotulo: 'Cautela', classe: styles.cautela },
  }[dia.paraVoce.qualidade];
}

function tituloDoDia(dia: CeuDoDia) {
  if (!dia.paraVoce) return `Clima ${dia.clima}`;
  return dia.paraVoce.pontoSensivel
    ? 'Dia de ir com calma'
    : `Dia de ${dia.paraVoce.tema}`;
}

/** O que a pessoa registrou no dia; vazio quando não há nada. */
function registrosDoDia(dia: DiaDaSemana | undefined) {
  if (!dia) return [];
  const pratica = praticaDoDia(dia);
  const itens: Array<[string, string]> = [];
  if (dia.prontidao !== null)
    itens.push(['Sua prontidão', `${dia.prontidao} de 100`]);
  if (dia.sonoMinutos !== null)
    itens.push(['Seu sono', formatarSono(dia.sonoMinutos)]);
  if (pratica > 0) itens.push(['Sua prática', `${pratica} min`]);
  if (dia.reflexao?.frase) itens.push(['Sua reflexão', dia.reflexao.frase]);
  return itens;
}

function LeituraDoDia({
  dia,
  hoje,
  registro,
  anterior,
  proximo,
}: {
  dia: CeuDoDia;
  hoje: string;
  registro: DiaDaSemana | undefined;
  anterior: (() => void) | null;
  proximo: (() => void) | null;
}) {
  const tom = tomDoDia(dia);
  const arte = arteDoTema(dia.paraVoce?.tema);
  return (
    <section aria-labelledby="titulo-leitura-do-dia" className={styles.leitura}>
      {arte ? (
        <Image
          src={arte}
          alt=""
          sizes="200px"
          className={styles.arteGrande}
          key={dia.data}
        />
      ) : null}
      <div className="min-w-0">
        <div aria-live="polite">
          <p className={styles.quando}>
            {dia.data === hoje ? 'Hoje, ' : ''}
            {dia.data === hoje
              ? formatar(DIA_LONGO, dia.data).toLocaleLowerCase('pt-BR')
              : formatar(DIA_LONGO, dia.data)}
            {tom ? (
              <span className={cn(styles.tom, tom.classe)}>{tom.rotulo}</span>
            ) : null}
          </p>
          <h3 id="titulo-leitura-do-dia">{tituloDoDia(dia)}</h3>
          <p className={styles.conselho}>
            {dia.paraVoce?.pontoSensivel
              ? 'A Lua passa pelo ponto mais sensível do seu mapa. Evite confrontos, riscos e decisões por impulso.'
              : comoFrase(
                  dia.paraVoce?.conselho ?? `dia que favorece ${dia.favorece}`
                )}
          </p>
          <dl className={styles.fatos}>
            {dia.paraVoce ? (
              <div>
                <dt>Bom para</dt>
                <dd>{comMaiuscula(dia.paraVoce.area)}</dd>
              </div>
            ) : null}
            <div>
              <dt>A Lua</dt>
              <dd>
                Em {dia.luaEm}, {dia.diaDaLua}
              </dd>
            </div>
            <div>
              <dt>O clima do dia</dt>
              <dd>{comMaiuscula(dia.clima)}</dd>
            </div>
            {registrosDoDia(registro).map(([rotulo, valor]) => (
              <div key={rotulo}>
                <dt>{rotulo}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={styles.passos}>
          <Button
            type="button"
            variant="outline"
            disabled={!anterior}
            onClick={() => anterior?.()}
          >
            <ArrowLeft aria-hidden="true" />
            Dia anterior
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!proximo}
            onClick={() => proximo?.()}
          >
            Próximo dia
            <ArrowRight aria-hidden="true" />
          </Button>
          <Button asChild>
            <Link href="/chat">
              <MessageCircle aria-hidden="true" />
              Conversar com a Lyra
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Dias({
  dias,
  escolhido,
  hoje,
  rotulo,
  onEscolher,
}: {
  dias: CeuDoDia[];
  escolhido: string;
  hoje: string;
  rotulo: string;
  onEscolher: (data: string) => void;
}) {
  const lista = React.useRef<HTMLUListElement>(null);
  const indice = Math.max(
    0,
    dias.findIndex((dia) => dia.data === escolhido)
  );

  // No celular a fileira desliza: o dia escolhido fica à vista, sem mexer
  // na rolagem da página.
  React.useEffect(() => {
    const fileira = lista.current;
    const item = fileira?.children[indice] as HTMLElement | undefined;
    if (!fileira || !item || fileira.scrollWidth <= fileira.clientWidth) return;
    fileira.scrollLeft =
      item.offsetLeft -
      fileira.offsetLeft -
      (fileira.clientWidth - item.offsetWidth) / 2;
  }, [indice]);

  return (
    <ul ref={lista} className={styles.dias} aria-label={rotulo}>
      {dias.map((dia, i) => {
        const tom = tomDoDia(dia);
        const arte = arteDoTema(dia.paraVoce?.tema);
        return (
          <li key={dia.data}>
            <button
              type="button"
              className={styles.dia}
              aria-pressed={i === indice}
              aria-controls="titulo-leitura-do-dia"
              onClick={() => onEscolher(dia.data)}
            >
              <strong>
                {dia.data === hoje ? 'Hoje' : formatar(DIA_CURTO, dia.data)}
              </strong>
              <small>{dataCurta(dia.data)}</small>
              {arte ? (
                <Image
                  src={arte}
                  alt=""
                  sizes="60px"
                  className={styles.artePequena}
                />
              ) : null}
              <span className={styles.tema}>
                {dia.paraVoce?.pontoSensivel
                  ? 'Ir com calma'
                  : comMaiuscula(dia.paraVoce?.tema ?? dia.clima)}
              </span>
              {tom ? (
                <span className={cn(styles.tom, tom.classe)}>{tom.rotulo}</span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Convite para voltar todos os dias (tarefa 272), com o tema de amanhã. */
function ConviteDiario({ amanha }: { amanha: CeuDoDia | undefined }) {
  const tema =
    amanha?.paraVoce && !amanha.paraVoce.pontoSensivel
      ? amanha.paraVoce.tema
      : null;
  return (
    <p className={styles.convite}>
      <Sparkles aria-hidden="true" />
      <span>
        <strong>Entre todos os dias na Lyra.</strong> O céu muda a cada dia, e a
        sua leitura também.{' '}
        {tema
          ? `Amanhã é dia de ${tema}: volte para ver os detalhes dele e dos próximos dias.`
          : 'Volte amanhã para ver mais detalhes dos próximos dias.'}
      </span>
    </p>
  );
}

type Aba = 'proximos' | 'passados';

/**
 * Os dias da semana pelo mapa da pessoa (tarefa 271): cada dia é um botão e
 * abre a própria leitura. Uma aba vai de hoje aos próximos 7 dias; a outra
 * volta aos 7 dias que passaram, com o que foi registrado em cada um.
 * Desde a tarefa 328 a leitura do dia escolhido vem num cartão próprio,
 * acima do cartão "Seu mapa védico na semana".
 */
export function DiasDaSemana({
  semana,
  children,
}: {
  semana: SemanaDaPessoa;
  /** Aviso extra no fim do cartão dos dias (ex.: o que falta no perfil). */
  children?: React.ReactNode;
}) {
  const { leitura, fim: hoje, dias: registros } = semana;
  const listas: Record<Aba, CeuDoDia[]> = {
    proximos: [
      ...leitura.passados.filter((dia) => dia.data === hoje),
      ...leitura.proxima.dias,
    ],
    passados: leitura.passados,
  };
  const [aba, setAba] = React.useState<Aba>('proximos');
  const [escolhidos, setEscolhidos] = React.useState<Record<Aba, string>>({
    proximos: hoje,
    passados: hoje,
  });
  const cartaoDaLeitura = React.useRef<HTMLDivElement>(null);

  const dias = listas[aba];
  const indice = Math.max(
    0,
    dias.findIndex((dia) => dia.data === escolhidos[aba])
  );
  const atual = dias[indice];

  const escolher = (data: string) =>
    setEscolhidos((antes) => ({ ...antes, [aba]: data }));
  const ir = (passo: number) => {
    const destino = dias[indice + passo];
    return destino ? () => escolher(destino.data) : null;
  };
  // A leitura fica acima dos dias: ao tocar num dia com ela fora da tela,
  // a página sobe até ela.
  const escolherETrazer = (data: string) => {
    escolher(data);
    const alvo = cartaoDaLeitura.current;
    if (alvo && alvo.getBoundingClientRect().top < 0) {
      const suave = !window.matchMedia('(prefers-reduced-motion: reduce)')
        .matches;
      alvo.scrollIntoView({
        block: 'start',
        behavior: suave ? 'smooth' : 'auto',
      });
    }
  };

  return (
    <>
      {atual ? (
        <div ref={cartaoDaLeitura} className={styles.ancoraDaLeitura}>
          <LeituraDoDia
            dia={atual}
            hoje={hoje}
            registro={registros.find((dia) => dia.data === atual.data)}
            anterior={ir(-1)}
            proximo={ir(1)}
          />
        </div>
      ) : null}
      <section
        aria-labelledby="titulo-leitura-da-semana"
        className={styles.cartao}
      >
        <Tabs value={aba} onValueChange={(valor) => setAba(valor as Aba)}>
          <div className={styles.cabecalho}>
            <h3 id="titulo-leitura-da-semana" className={styles.titulo}>
              Seu mapa védico na semana
            </h3>
            <TabsList className={styles.abas} aria-label="Qual semana ver">
              <TabsTrigger value="proximos">Próximos dias</TabsTrigger>
              <TabsTrigger value="passados">Semana que passou</TabsTrigger>
            </TabsList>
          </div>
          <ConviteDiario amanha={leitura.proxima.dias[0]} />
          <TabsContent value="proximos" className="mt-0">
            <p className={styles.resumo}>{leitura.proxima.resumo}</p>
            <Dias
              rotulo="Hoje e os próximos dias"
              dias={listas.proximos}
              escolhido={escolhidos.proximos}
              hoje={hoje}
              onEscolher={escolherETrazer}
            />
          </TabsContent>
          <TabsContent value="passados" className="mt-0">
            <p className={styles.resumo}>{leitura.resumo}</p>
            <Dias
              rotulo="Dias da semana que passou"
              dias={listas.passados}
              escolhido={escolhidos.passados}
              hoje={hoje}
              onEscolher={escolherETrazer}
            />
          </TabsContent>
        </Tabs>
        {children}
      </section>
    </>
  );
}
