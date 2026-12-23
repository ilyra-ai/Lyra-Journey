import Image, { type StaticImageData } from 'next/image';

import lua from '@/assets/celestial/lua-transparente.png';
import desgaste from '@/assets/celestial/temas/desgaste.png';
import grandeApoio from '@/assets/celestial/temas/grande-apoio.png';
import realizacao from '@/assets/celestial/temas/realizacao.png';
import resistencias from '@/assets/celestial/temas/resistencias.png';
import type { LeituraDeHoje as Leitura } from '@/lib/painel/leitura-de-hoje';
import { cn } from '@/lib/utils';

import destaque from './DestaqueDourado.module.css';
import styles from './LeituraDeHoje.module.css';
import { PerguntaDaNoite } from './PerguntaDaNoite';
import { SequenciaDeDias } from './SequenciaDeDias';
import { arteDoTema } from './temas-do-dia';

const BLOCOS: ReadonlyArray<{
  id: 'dicas' | 'conflitos' | 'fazer' | 'evitar';
  titulo: string;
  emoji: string;
  arte: StaticImageData;
}> = [
  { id: 'dicas', titulo: 'Dicas', emoji: '💡', arte: grandeApoio },
  {
    id: 'conflitos',
    titulo: 'Possíveis conflitos',
    emoji: '⚡',
    arte: resistencias,
  },
  { id: 'fazer', titulo: 'O que fazer', emoji: '✅', arte: realizacao },
  { id: 'evitar', titulo: 'O que evitar', emoji: '🚫', arte: desgaste },
];

/** Leitura do dia e convite para voltar amanhã (tarefa 258). */
export function LeituraDeHoje({ leitura }: { leitura: Leitura }) {
  return (
    <section className={styles.cartao} aria-labelledby="titulo-leitura-de-hoje">
      <header className={styles.cabecalho}>
        <Image
          src={arteDoTema(leitura.tema ?? undefined) ?? lua}
          alt=""
          sizes="96px"
        />
        <div>
          <h2 id="titulo-leitura-de-hoje">{leitura.titulo}</h2>
          <p>{leitura.resumo}</p>
        </div>
      </header>
      {/* O porquê do dia, lido no mapa da pessoa (tarefa 311). */}
      {leitura.paraVoce.length ? (
        <section className={styles.paraVoce} aria-labelledby="titulo-para-voce">
          <h3 id="titulo-para-voce">
            <span aria-hidden="true">✨</span> Para você, hoje
          </h3>
          <ul>
            {leitura.paraVoce.map((frase) => (
              <li key={frase}>{frase}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <SequenciaDeDias data={leitura.data} />
      <PerguntaDaNoite data={leitura.data} />
      <h3 className={styles.comoSera}>
        <span aria-hidden="true">🌞</span> Como será o seu dia hoje
      </h3>
      <div className={styles.blocos}>
        {BLOCOS.map((bloco) => (
          <section
            key={bloco.id}
            className={styles.bloco}
            // Cada bloco com o seu tom (tarefa 325).
            data-bloco={bloco.id}
            // "O que evitar" pede atenção (tarefa 312).
            data-atencao={bloco.id === 'evitar' || undefined}
          >
            <div className={styles.tituloDoBloco}>
              <Image src={bloco.arte} alt="" sizes="48px" />
              <h4>
                <span aria-hidden="true">{bloco.emoji}</span> {bloco.titulo}
              </h4>
            </div>
            <ul>
              {leitura[bloco.id].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

/**
 * Convite para voltar amanhã: fica logo antes da Linha temporal, que mostra
 * os próximos dias (tarefa 314).
 */
export function AvisoDeAmanha({
  amanha,
}: {
  amanha: NonNullable<Leitura['amanha']>;
}) {
  return (
    <div className={cn(styles.amanha, destaque.cartao)}>
      <Image src={lua} alt="" sizes="76px" className={destaque.arte} />
      <div>
        {/* Destaque da tarefa 368. */}
        <span className={destaque.selo}>
          <span aria-hidden="true">🔮</span>
          Amanhã
        </span>
        <p>{amanha.resumo}</p>
        {amanha.detalhes.length ? (
          <ul className={styles.detalhesDeAmanha}>
            {amanha.detalhes.map((detalhe) => (
              <li key={detalhe}>{detalhe}</li>
            ))}
          </ul>
        ) : null}
        <strong>
          <span aria-hidden="true">✨</span> Acesse novamente amanhã para ver o
          seu dia
        </strong>
      </div>
    </div>
  );
}
