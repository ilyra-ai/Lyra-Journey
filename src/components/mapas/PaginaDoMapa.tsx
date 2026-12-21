'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';

import {
  type AbaDoMapa,
  hrefDoMapa,
  MAPAS_DO_MENU,
} from '@/components/dashboard/navegacao-do-painel';
import {
  resumoDoMapa,
  resumoDoOcidental,
} from '@/components/dashboard/leitura-do-cartao';
import {
  MapaOcidentalDaPessoa,
  MapaQuanticoDaPessoa,
  MapaSamadhiDaPessoa,
  MapaVedicoDaPessoa,
} from '@/components/dashboard/MapasDaPessoa';
import { AppShell } from '@/components/layout/AppShell';
import { SplashScreen } from '@/components/SplashScreen';
import { useAuth } from '@/context/AuthContext';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { ouvirMapaAtualizado } from '@/lib/astrology/evento-do-mapa';
import type { PainelCelestial } from '@/lib/astrology/painel-celestial';
import type { MapaOcidentalDoTitular } from '@/lib/astrology/tropical-do-perfil';
import { buscarJson } from '@/lib/http/transporte';

import styles from './PaginaDoMapa.module.css';

const MapaCompleto = dynamic(
  () =>
    import('@/components/profile/MapaVedicoCard').then((m) => m.MapaVedicoCard),
  { loading: () => <p role="status">Carregando o mapa completo…</p> }
);
const MapaOcidental = dynamic(
  () =>
    import('@/components/dashboard/MapaOcidental').then((m) => m.MapaOcidental),
  { loading: () => <p role="status">Desenhando o seu mapa…</p> }
);

type Painel = PainelCelestial;

async function pedir<T>(rota: string) {
  const resposta = await buscarJson(rota, { cache: 'no-store' });
  if (!resposta.ok) throw new Error(resposta.falha.message);
  return resposta.corpo as T;
}
const registrarErro = (erro: unknown) =>
  console.error('Falha ao abrir a página do mapa:', erro);

/**
 * Página própria de cada mapa (tarefa 309): o menu "Mapas" abre só o mapa
 * escolhido, com o desenho da pessoa, o resumo e, abaixo, o mapa completo
 * para explorar. Os outros mapas ficam a um toque, no alto da página.
 */
export function PaginaDoMapa({ aba }: { aba: AbaDoMapa }) {
  const { session } = useAuth();
  if (session === undefined) return <SplashScreen />;
  // O AuthContext redireciona quando não há sessão.
  if (!session) return null;
  return (
    <AppShell>
      <ConteudoDoMapa aba={aba} usuario={session.user.id} />
    </AppShell>
  );
}

function ConteudoDoMapa({ aba, usuario }: { aba: AbaDoMapa; usuario: string }) {
  const [versao, setVersao] = useState(0);
  useEffect(() => ouvirMapaAtualizado(() => setVersao((v) => v + 1)), []);
  const ocidentalPedido = aba === 'ocidental';
  const lerPainel = useCallback(
    () => pedir<Painel>('/api/astrologia/painel'),
    []
  );
  const lerOcidental = useCallback(
    () => pedir<MapaOcidentalDoTitular>('/api/astrologia/ocidental'),
    []
  );
  const painel = useKeyedResource<Painel | null>(
    ocidentalPedido ? null : `${usuario}:${versao}`,
    lerPainel,
    registrarErro,
    null
  );
  const ocidental = useKeyedResource<MapaOcidentalDoTitular | null>(
    ocidentalPedido ? `${usuario}:${versao}` : null,
    lerOcidental,
    registrarErro,
    null
  );
  const atual = MAPAS_DO_MENU.find((mapa) => mapa.aba === aba)!;
  const carregando = ocidentalPedido ? ocidental.loading : painel.loading;
  const erro = ocidentalPedido ? ocidental.error : painel.error;
  const dados = painel.data;
  const resumo =
    aba === 'ocidental'
      ? ocidental.data?.leitura
        ? resumoDoOcidental(ocidental.data.leitura)
        : []
      : dados?.leitura
        ? resumoDoMapa(dados.leitura, aba)
        : [];

  const desenho =
    ocidentalPedido && ocidental.data?.mapa ? (
      <MapaOcidentalDaPessoa
        mapa={ocidental.data.mapa}
        horaEstimada={ocidental.data.horaEstimada}
      />
    ) : aba === 'vedico' && dados?.mapa ? (
      <MapaVedicoDaPessoa mapa={dados.mapa} externos={dados.externos} />
    ) : aba === 'samadhi' && dados?.mapa && dados.leitura ? (
      <MapaSamadhiDaPessoa mapa={dados.mapa} samadhi={dados.leitura.samadhi} />
    ) : aba === 'quantum' && dados?.mapa ? (
      <MapaQuanticoDaPessoa mapa={dados.mapa} />
    ) : null;

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <p className={styles.sobretitulo}>Seus mapas</p>
        <h2 className={styles.titulo}>{atual.nome}</h2>
        <p className={styles.descricao}>{atual.descricao}</p>
        <nav aria-label="Seus mapas" className={styles.outros}>
          {MAPAS_DO_MENU.map((mapa) => (
            <Link
              key={mapa.aba}
              href={hrefDoMapa(mapa.aba)}
              aria-current={mapa.aba === aba ? 'page' : undefined}
              className={styles.outro}
            >
              <Image src={mapa.arte} alt="" width={28} height={28} />
              {mapa.nome.replace('Mapa ', '')}
            </Link>
          ))}
        </nav>
      </header>

      <section className={styles.cartao} aria-labelledby="titulo-seu-desenho">
        <h2 id="titulo-seu-desenho" className="sr-only">
          O seu desenho
        </h2>
        <div className={styles.desenho}>
          {desenho ??
            (carregando ? (
              <p role="status">Desenhando o seu mapa…</p>
            ) : (
              <Image src={atual.arte} alt="" sizes="320px" />
            ))}
        </div>
        <div className={styles.resumo}>
          <p className={styles.rotulo}>Em resumo</p>
          {carregando ? (
            <p role="status">Calculando a sua leitura…</p>
          ) : erro instanceof Error ? (
            <p role="alert">{erro.message}</p>
          ) : resumo.length ? (
            resumo.map((paragrafo) => <p key={paragrafo}>{paragrafo}</p>)
          ) : (
            <p>
              Complete o seu perfil para calcular este mapa.{' '}
              <Link href="/profile" className={styles.link}>
                Ir para o perfil
              </Link>
            </p>
          )}
        </div>
      </section>

      <section aria-label="Mapa completo" className={styles.completo}>
        {aba === 'ocidental' ? (
          ocidental.data?.mapa ? (
            <div className={styles.cartao}>
              <MapaOcidental {...ocidental.data} />
            </div>
          ) : null
        ) : (
          <MapaCompleto so={aba} />
        )}
      </section>
    </div>
  );
}
