import Image from 'next/image';
import Link from 'next/link';
import { HeartHandshake } from 'lucide-react';

import coracao from '@/assets/celestial/temas/amizade.png';
import { cn } from '@/lib/utils';

import {
  MolduraCelestial,
  hospedeiroDaMoldura,
  type NivelDaMoldura,
} from './MolduraCelestial';
import styles from './CartaoAlmaGemea.module.css';

/** Uma chamada por dia, para o convite não ficar sempre igual. */
const CHAMADAS = [
  'Será que você já encontrou a sua alma gêmea?',
  'Dois mapas, uma conversa: o que une você a quem você ama?',
  'Compare o seu céu com o de alguém especial.',
  'O que o céu diz sobre vocês dois?',
  'Descubra onde os seus mapas se encontram.',
] as const;

export function chamadaDoDia(data: string) {
  const soma = [...data].reduce(
    (total, letra) => total + letra.charCodeAt(0),
    0
  );
  return CHAMADAS[soma % CHAMADAS.length];
}

/**
 * Destaque da Alma Gêmea ao lado de Seu signo (tarefa 336): um convite para a
 * pessoa saber que a comparação entre dois mapas existe no app.
 */
export function CartaoAlmaGemea({
  data,
  className,
  moldura,
}: {
  /** Moldura celestial do cartão (tarefa 332). */
  moldura?: NivelDaMoldura;
  /** Data de hoje (AAAA-MM-DD), que escolhe a chamada do dia. */
  data: string;
  className?: string;
}) {
  return (
    <Link
      href="/conexoes"
      className={cn(styles.cartao, moldura && hospedeiroDaMoldura, className)}
      aria-labelledby="titulo-alma-gemea"
      aria-describedby="chamada-alma-gemea"
    >
      {moldura ? <MolduraCelestial nivel={moldura} /> : null}
      <span className={styles.selo}>💞 Novo para você</span>
      <span className={styles.arte} aria-hidden="true">
        <span className={styles.orbita}>
          <span className={styles.astro} />
          <span className={cn(styles.astro, styles.astroDois)} />
        </span>
        <Image src={coracao} alt="" sizes="150px" />
      </span>
      <span className={styles.texto}>
        <span id="titulo-alma-gemea" className={styles.titulo}>
          Alma Gêmea
        </span>
        <span id="chamada-alma-gemea" className={styles.chamada}>
          {chamadaDoDia(data)}
        </span>
        <span className={styles.botao}>
          {/* Ícone no lugar da seta (tarefa 386). */}
          <HeartHandshake aria-hidden="true" />
          Comparar mapas
        </span>
      </span>
    </Link>
  );
}
