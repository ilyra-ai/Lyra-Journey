import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Lock } from 'lucide-react';

import bemEstar from '@/assets/celestial/temas/bem-estar.png';
import grandeApoio from '@/assets/celestial/temas/grande-apoio.png';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lua from '@/assets/celestial/lua-transparente.png';
import amizade from '@/assets/celestial/temas/amizade.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';
import realizacao from '@/assets/celestial/temas/realizacao.png';
import { buttonVariants } from '@/components/ui/button';

import styles from './PainelDoConvidado.module.css';

interface Amostra {
  titulo: string;
  texto: string;
  arte: StaticImageData;
}

/** O que existe no app e abre com um plano; nenhum dado de exemplo. */
const AMOSTRAS: readonly Amostra[] = [
  {
    titulo: 'Mapa Védico',
    texto: 'O seu céu de nascimento casa por casa e o período que você vive.',
    arte: ceu,
  },
  {
    titulo: 'Seus vínculos',
    texto: 'O que o seu mapa diz sobre pai, mãe, irmãos, filhos e par.',
    arte: amizade,
  },
  {
    titulo: 'Converse com a Lyra',
    texto: 'Pergunte o que quiser: ela responde com o seu mapa na mão.',
    arte: lua,
  },
  {
    titulo: 'Meu Futuro',
    texto: 'Os caminhos que o seu céu abre e o que cada um pede de você.',
    arte: realizacao,
  },
  {
    titulo: 'Mapa Lyra DM Samādhi',
    texto: 'A leitura que junta corpo, mente e o momento do céu.',
    arte: lotus,
  },
  {
    titulo: 'Mapa Quântico',
    texto: 'O ritmo e a coerência do seu dia, hora a hora.',
    arte: esfera,
  },
  {
    titulo: 'Sua semana',
    texto: 'Os melhores dias da sua semana e o que guardar para depois.',
    arte: bemEstar,
  },
  {
    titulo: 'Meu céu avançado',
    texto: 'As camadas do seu mapa que quase ninguém mostra.',
    arte: grandeApoio,
  },
];

interface Props {
  modo: string;
  titulo: string;
  texto: string;
  /** `h1` na página do convidado; no app, o cabeçalho já tem o `h1`. */
  nivelDoTitulo?: 'h1' | 'h2';
  destinoDosPlanos: string;
  segundaAcao: ReactNode;
  leitura: ReactNode;
}

/**
 * O painel de quem ainda não abriu o app: a leitura gratuita e o que cada
 * plano abre, com cadeado. Serve ao convidado (tarefa 269) e ao perfil Free
 * (tarefa 282), para os dois verem sempre a mesma coisa.
 */
export function VitrineDoApp({
  modo,
  titulo,
  texto,
  nivelDoTitulo: Titulo = 'h1',
  destinoDosPlanos,
  segundaAcao,
  leitura,
}: Props) {
  return (
    <>
      <section className={styles.faixa} aria-labelledby="titulo-convidado">
        <div>
          <p className={styles.modo}>{modo}</p>
          <Titulo id="titulo-convidado">{titulo}</Titulo>
          <p>{texto}</p>
        </div>
        <div className={styles.acoes}>
          <Link
            href={destinoDosPlanos}
            className={buttonVariants({ size: 'lg' })}
          >
            Ver os planos
            <ArrowRight aria-hidden="true" />
          </Link>
          {segundaAcao}
        </div>
      </section>

      <div className={styles.grade}>
        <section className={styles.cartao} aria-labelledby="titulo-do-sol">
          <h2 id="titulo-do-sol">Seu signo</h2>
          {leitura}
        </section>
        <section aria-labelledby="titulo-bloqueados">
          <h2 id="titulo-bloqueados" className={styles.subtitulo}>
            O que espera por você
          </h2>
          <ul className={styles.amostras}>
            {AMOSTRAS.map((amostra) => (
              <li key={amostra.titulo}>
                <Link href={destinoDosPlanos} className={styles.amostra}>
                  <Image
                    src={amostra.arte}
                    alt=""
                    width={72}
                    height={72}
                    className={styles.arte}
                  />
                  <span>
                    <strong>{amostra.titulo}</strong>
                    <small>{amostra.texto}</small>
                  </span>
                  <Lock className={styles.cadeado} aria-hidden="true" />
                  <span className="sr-only">(bloqueado: abre os planos)</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
