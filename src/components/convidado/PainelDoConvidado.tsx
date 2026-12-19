'use client';

import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { ArrowRight, Lock } from 'lucide-react';

import bemEstar from '@/assets/celestial/temas/bem-estar.png';
import grandeApoio from '@/assets/celestial/temas/grande-apoio.png';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import lua from '@/assets/celestial/lua-transparente.png';
import amizade from '@/assets/celestial/temas/amizade.png';
import lotus from '@/assets/celestial/temas/sensibilidade.png';
import realizacao from '@/assets/celestial/temas/realizacao.png';
import identidade from '@/components/public/CelestialIdentity.module.css';
import navegacao from '@/components/layout/CelestialNavigation.module.css';
import { MadeWithIlyra } from '@/components/made-with-ilyra';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { CabecalhoDoConvidado } from './CabecalhoDoConvidado';
import { CADASTRO, DESTINO_DOS_PLANOS } from './destinos';
import { LeituraDoConvidado } from './LeituraDoConvidado';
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

/**
 * O app em modo convidado (tarefa 269): abre direto, sem pop-up e sem conta.
 * A leitura do Sol é de verdade e gratuita; o resto aparece com cadeado e
 * leva aos planos. Sem sessão, toda API do app já recusa o convidado.
 */
export function PainelDoConvidado() {
  return (
    <div
      className={cn(
        identidade.theme,
        navegacao.appBackground,
        'lyra-app flex min-h-screen flex-col'
      )}
    >
      <CabecalhoDoConvidado />
      <main id="conteudo-principal" className={styles.conteudo}>
        <section className={styles.faixa} aria-labelledby="titulo-convidado">
          <div>
            <p className={styles.modo}>Modo convidado</p>
            <h1 id="titulo-convidado">Dê uma volta pelo seu céu</h1>
            <p>
              Comece pelo seu Sol, grátis. Tudo o que tem cadeado abre quando
              você escolhe um plano.
            </p>
          </div>
          <div className={styles.acoes}>
            <Link
              href={DESTINO_DOS_PLANOS}
              className={buttonVariants({ size: 'lg' })}
            >
              Ver os planos
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link
              href={CADASTRO}
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
            >
              Criar conta
            </Link>
          </div>
        </section>

        <div className={styles.grade}>
          <section className={styles.cartao} aria-labelledby="titulo-do-sol">
            <h2 id="titulo-do-sol">Seu signo</h2>
            <LeituraDoConvidado />
          </section>
          <section aria-labelledby="titulo-bloqueados">
            <h2 id="titulo-bloqueados" className={styles.subtitulo}>
              O que espera por você
            </h2>
            <ul className={styles.amostras}>
              {AMOSTRAS.map((amostra) => (
                <li key={amostra.titulo}>
                  <Link href={DESTINO_DOS_PLANOS} className={styles.amostra}>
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
      </main>
      <MadeWithIlyra />
    </div>
  );
}
