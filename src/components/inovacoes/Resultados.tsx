'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';

import lua from '@/assets/celestial/lua-transparente.png';
import sol from '@/assets/celestial/temas/realizacao.png';
import { arteDoSigno } from '@/components/dashboard/signos';
import {
  areaDaCasa,
  jeitoDoSigno,
  leituraDoTransito,
  LINHA_SIMPLES,
  linhasPerto,
  NOME_DO_TOM,
  planetaSimples,
  signoDaLongitude,
  tituloDoEclipse,
  type Angulo,
} from '@/lib/astrology/inovacoes/linguagem';
import { cn } from '@/lib/utils';

import styles from './Inovacoes.module.css';
import type { Eclipse, Resultado, Tipo, Transito } from './tipos';

const ANGULOS: Angulo[] = ['AS', 'DS', 'MC', 'IC'];

function quando(utc: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(utc));
}

function instanteUtc(utc: string) {
  return `${utc.slice(0, 16).replace('T', ' ')} UTC`;
}

function grau(valor: number) {
  return `${valor.toFixed(2).replace('.', ',')}°`;
}

function maiuscula(texto: string) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function Detalhes({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <details className={styles.detalhes}>
      <summary>{titulo}</summary>
      <div>{children}</div>
    </details>
  );
}

function ArteDoSigno({ signo }: { signo: string }) {
  const arte = arteDoSigno(signo);
  return arte ? <Image src={arte} alt="" sizes="104px" /> : null;
}

const chaveDo = (evento: Transito) =>
  evento.utc + evento.transito + evento.natal + evento.aspecto;

function ListaDeTransitos({ eventos }: { eventos: Transito[] }) {
  return (
    <ul className={styles.lista}>
      {eventos.map((evento) => {
        const leitura = leituraDoTransito(evento);
        return (
          <li key={chaveDo(evento)} className={styles.item}>
            <div className={styles.quando}>
              <span>{quando(evento.utc)}</span>
              <span className={styles.tom} data-tom={leitura.tom}>
                {NOME_DO_TOM[leitura.tom]}
              </span>
            </div>
            <p>
              <strong>{leitura.texto}</strong>
            </p>
            <p>{leitura.dica}</p>
          </li>
        );
      })}
    </ul>
  );
}

function Transitos({ eventos }: { eventos: Transito[] }) {
  // A Lua anda rápido e gera dezenas de passagens de poucas horas; os outros
  // planetas marcam o período e vêm primeiro.
  const marcantes = eventos.filter((evento) => evento.transito !== 'lua');
  const daLua = eventos.filter((evento) => evento.transito === 'lua');
  return (
    <>
      <h3 className={styles.subtitulo}>Datas mais marcantes</h3>
      {marcantes.length > 0 ? (
        <ListaDeTransitos eventos={marcantes} />
      ) : (
        <p>
          Nenhuma data marcante neste período. Escolha um período maior ou veja
          as passagens da Lua.
        </p>
      )}
      {daLua.length > 0 ? (
        <Detalhes titulo={`O clima de cada dia, pela Lua (${daLua.length})`}>
          <p className={styles.apoio}>
            Duram poucas horas e mexem com o humor do dia.
          </p>
          <ListaDeTransitos eventos={daLua} />
        </Detalhes>
      ) : null}
      {eventos.length > 0 ? (
        <Detalhes titulo="Dados técnicos">
          <ul className={styles.tecnicos}>
            {eventos.map((evento) => (
              <li key={chaveDo(evento)}>
                {instanteUtc(evento.utc)} · {leituraDoTransito(evento).tecnico}{' '}
                · grau {grau(evento.longitudeNatal)}
                {evento.movimento === 'retrogrado' ? ' · retrógrado' : ''}
              </li>
            ))}
          </ul>
        </Detalhes>
      ) : null}
    </>
  );
}

function MapaInterno({
  tipo,
  dados,
}: {
  tipo: 'd9' | 'd10';
  dados: Resultado;
}) {
  const signo = dados.ascendente?.nomeDoSigno;
  const amor = tipo === 'd9';
  return (
    <>
      {signo ? (
        <div className={styles.destaque}>
          <ArteDoSigno signo={signo} />
          <div className={styles.texto}>
            <h3 className={styles.subtitulo}>
              {amor
                ? `Você amadurece no jeito de ${signo}`
                : `Você trabalha no jeito de ${signo}`}
            </h3>
            <p>
              {amor
                ? `Com o tempo e nas relações mais sérias, você tende a agir ${jeitoDoSigno(signo)}.`
                : `Na carreira, você tende a se destacar quando age ${jeitoDoSigno(signo)}.`}
            </p>
          </div>
        </div>
      ) : (
        <p>Com a hora de nascimento no perfil, esta leitura fica completa.</p>
      )}
      <h3 className={styles.subtitulo}>
        {amor ? 'O que amadurece em você' : 'O que você leva ao trabalho'}
      </h3>
      <ul className={styles.lista}>
        {(dados.planetas ?? []).map((posicao) => {
          const planeta = planetaSimples(posicao.graha);
          const area = areaDaCasa(posicao.casa);
          return (
            <li key={posicao.graha} className={cn(styles.item, styles.comArte)}>
              <ArteDoSigno signo={posicao.nomeDoSigno} />
              <div className={styles.texto}>
                <p>
                  <strong>{maiuscula(planeta.naPessoa)}</strong>
                </p>
                <p>
                  {maiuscula(jeitoDoSigno(posicao.nomeDoSigno))}.
                  {area ? ` Área da vida: ${area}.` : ''}
                </p>
                <p className={styles.apoio}>
                  {planeta.nome} em {posicao.nomeDoSigno}
                  {posicao.casa ? ` · casa ${posicao.casa}` : ''}
                </p>
                {posicao.vargottama ? (
                  <span className={styles.selo}>
                    Traço forte: igual no mapa principal
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function pontosNoMapa(pontos: { latitude: number; longitude: number }[]) {
  return pontos
    .map(
      (ponto) => `${(ponto.longitude + 180) * 2},${(90 - ponto.latitude) * 2}`
    )
    .join(' ');
}

function Lugares({ dados, local }: { dados: Resultado; local: string }) {
  const [planeta, setPlaneta] = useState('todos');
  const linhas = dados.linhas ?? [];
  const consultado = dados.comparacao?.localConsultado;
  const perto = consultado ? linhasPerto(linhas, consultado) : [];
  const nomes = [...new Set(linhas.map((linha) => linha.planeta))];
  const visiveis = linhas.filter(
    (linha) => planeta === 'todos' || linha.planeta === planeta
  );
  return (
    <>
      <h3 className={styles.subtitulo}>O que {local} desperta em você</h3>
      {perto.length > 0 ? (
        <ul className={styles.lista}>
          {perto.map((linha) => (
            <li key={linha.planeta + linha.angulo} className={styles.item}>
              <div className={styles.quando}>
                <span>{LINHA_SIMPLES[linha.angulo].nome}</span>
                <span>a {Math.round(linha.km)} km</span>
              </div>
              <p>
                <strong>
                  {maiuscula(planetaSimples(linha.planeta).naPessoa)}:{' '}
                  {LINHA_SIMPLES[linha.angulo].efeito}.
                </strong>
              </p>
              <p className={styles.apoio}>
                {linha.planeta} · {LINHA_SIMPLES[linha.angulo].tecnico}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          Nenhuma linha sua passa perto daqui. É um lugar neutro, sem um tema
          que se destaque. Experimente outra cidade.
        </p>
      )}
      <h3 className={styles.subtitulo}>As suas linhas no mundo</h3>
      <label className={cn(styles.campoComRotulo, styles.filtro)}>
        Mostrar no mapa
        <select
          className={styles.campo}
          value={planeta}
          onChange={(evento) => setPlaneta(evento.target.value)}
        >
          <option value="todos">Todos os planetas</option>
          {nomes.map((nome) => (
            <option key={nome} value={nome}>
              {nome}: {planetaSimples(nome).naPessoa}
            </option>
          ))}
        </select>
      </label>
      <svg
        role="img"
        aria-label={`Mapa do mundo com as suas linhas e ${local} em destaque`}
        viewBox="0 0 720 360"
        className={styles.mapa}
      >
        <image
          href="/world-countries.svg"
          x="0"
          y="0"
          width="720"
          height="360"
        />
        {visiveis.flatMap((linha) =>
          linha.segmentos.map((segmento, indice) => (
            <polyline
              key={`${linha.planeta}${linha.angulo}${indice}`}
              points={pontosNoMapa(segmento)}
              className={styles.linha}
              data-angulo={linha.angulo}
            >
              <title>
                {`${linha.planeta}: ${LINHA_SIMPLES[linha.angulo].nome}`}
              </title>
            </polyline>
          ))
        )}
        {consultado ? (
          <circle
            cx={(consultado.longitude + 180) * 2}
            cy={(90 - consultado.latitude) * 2}
            r="6"
            fill="hsl(var(--destructive))"
            stroke="hsl(var(--card))"
            strokeWidth="2"
          />
        ) : null}
      </svg>
      <ul className={styles.legenda}>
        {ANGULOS.map((angulo) => (
          <li key={angulo}>
            <i data-angulo={angulo} aria-hidden="true" />
            <div>
              <strong>{LINHA_SIMPLES[angulo].nome}</strong>
              <span>{LINHA_SIMPLES[angulo].tecnico}</span>
            </div>
          </li>
        ))}
      </ul>
      <Detalhes titulo="Dados técnicos">
        <ul className={styles.tecnicos}>
          {dados.comparacao ? (
            <li>
              Ascendente no nascimento:{' '}
              {grau(dados.comparacao.ascendenteOriginal)} · neste lugar:{' '}
              {grau(dados.comparacao.ascendenteRelocado)}
            </li>
          ) : null}
          <li>{dados.limite}</li>
          <li>Contornos do mundo: Natural Earth (domínio público).</li>
        </ul>
      </Detalhes>
    </>
  );
}

function Retornos({
  dados,
  corpo,
  local,
}: {
  dados: Resultado;
  corpo: 'sol' | 'lua';
  local: string;
}) {
  const retornos = dados.retornos ?? [];
  if (retornos.length === 0) {
    return <p>Nenhum recomeço neste período. Escolha um período maior.</p>;
  }
  return (
    <>
      <p className={styles.apoio}>
        Calculado para quem está em {local} nesse dia.
      </p>
      <ul className={styles.lista}>
        {retornos.map((retorno) => {
          const signo = signoDaLongitude(retorno.ascendente);
          const foco = areaDaCasa(
            retorno.planetas.find((item) => item.planeta === corpo)?.casa ??
              null
          );
          return (
            <li key={retorno.instanteUtc} className={styles.item}>
              <div className={styles.comArte}>
                <ArteDoSigno signo={signo} />
                <div className={styles.texto}>
                  <p className={styles.quando}>{quando(retorno.instanteUtc)}</p>
                  <p>
                    <strong>
                      {corpo === 'sol'
                        ? 'Começa o seu novo ano pessoal.'
                        : 'O seu mês emocional recomeça.'}
                    </strong>
                  </p>
                  <p>
                    O tom é de {signo}: viva este ciclo {jeitoDoSigno(signo)}.
                    {foco ? ` Área em foco: ${foco}.` : ''}
                  </p>
                </div>
              </div>
              <Detalhes titulo="Dados técnicos">
                <ul className={styles.tecnicos}>
                  <li>
                    {instanteUtc(retorno.instanteUtc)} · ascendente{' '}
                    {grau(retorno.ascendente)}
                  </li>
                  {retorno.planetas.map((item) => (
                    <li key={item.planeta}>
                      {planetaSimples(item.planeta).nome}:{' '}
                      {signoDaLongitude(item.longitude)}, {grau(item.longitude)}{' '}
                      · casa {item.casa}
                    </li>
                  ))}
                </ul>
              </Detalhes>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Eclipses({ eventos, local }: { eventos: Eclipse[]; local: string }) {
  if (eventos.length === 0) {
    return <p>Nenhum eclipse neste período. Escolha um período maior.</p>;
  }
  return (
    <>
      <ul className={styles.lista}>
        {eventos.map((evento) => {
          const solar = evento.tipo === 'solar';
          const cobertura =
            evento.visivel && evento.obscuracao
              ? Math.round(evento.obscuracao * 100)
              : 0;
          return (
            <li
              key={evento.utc + evento.tipo}
              className={cn(styles.item, styles.comArte)}
            >
              <Image src={solar ? sol : lua} alt="" sizes="64px" />
              <div className={styles.texto}>
                <p className={styles.quando}>{quando(evento.utc)}</p>
                <p>
                  <strong>
                    {tituloDoEclipse(evento.tipo, evento.classificacao)}
                  </strong>
                </p>
                <p
                  className={styles.tom}
                  data-tom={evento.visivel ? 'favoravel' : 'destaque'}
                >
                  {evento.visivel
                    ? `Dá para ver de ${local}, com céu limpo`
                    : `Não aparece no céu de ${local}`}
                </p>
                {cobertura > 0 ? (
                  <p>
                    Cobre cerca de {cobertura}% {solar ? 'do Sol' : 'da Lua'}.
                  </p>
                ) : null}
                <p>
                  {solar
                    ? 'Tempo de começos: pense no que você quer iniciar.'
                    : 'Tempo de fechamentos: solte o que já terminou.'}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={styles.apoio}>
        Nunca olhe para o Sol sem um filtro próprio para eclipse.
      </p>
    </>
  );
}

export function Resultados({
  tipo,
  dados,
  local,
  corpo,
}: {
  tipo: Tipo;
  dados: Resultado;
  local: string;
  corpo: 'sol' | 'lua';
}) {
  switch (tipo) {
    case 'transitos':
      return <Transitos eventos={(dados.eventos ?? []) as Transito[]} />;
    case 'd9':
    case 'd10':
      return <MapaInterno tipo={tipo} dados={dados} />;
    case 'astrocartografia':
      return <Lugares dados={dados} local={local} />;
    case 'retornos':
      return <Retornos dados={dados} corpo={corpo} local={local} />;
    case 'eclipses':
      return (
        <Eclipses eventos={(dados.eventos ?? []) as Eclipse[]} local={local} />
      );
  }
}
