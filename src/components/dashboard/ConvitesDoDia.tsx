import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

import coracao from '@/assets/celestial/temas/amizade.png';
import esfera from '@/assets/celestial/esfera-quantum-transparente.png';
import apoio from '@/assets/celestial/temas/grande-apoio.png';
import { cn } from '@/lib/utils';

import styles from './ConvitesDoDia.module.css';

/** Quantos convites cabem no topo do Início (tarefa 377). */
export const LIMITE_DE_CONVITES = 4;

/** Frases que mudam a cada dia, para o convite ter sempre um motivo novo. */
const FRASES = {
  alma: [
    'O que o céu diz sobre vocês dois hoje?',
    'Compare o seu mapa com o de alguém especial.',
    'Onde os seus mapas se encontram?',
  ],
  futuro: [
    'Uma dúvida, três caminhos: qual história você quer ler?',
    'Imagine o próximo passo antes de dá-lo.',
    'Escreva a pergunta que não sai da sua cabeça.',
  ],
  vinculos: [
    'Como está a energia entre você e quem você ama hoje?',
    'Quem da sua família pede mais atenção hoje?',
    'Veja quem está do seu lado neste momento.',
  ],
  dia: [
    'O tema do seu dia já está esperando por você.',
    'Abra a leitura de hoje e comece com calma.',
    'Seu céu de hoje tem um recado para você.',
  ],
} as const;

type Tipo = keyof typeof FRASES;

export function fraseDoDia(tipo: Tipo, data: string) {
  const lista = FRASES[tipo];
  const soma = [...data].reduce(
    (total, letra) => total + letra.charCodeAt(0),
    0
  );
  return lista[soma % lista.length];
}

type Convite = {
  tipo: Tipo;
  emoji: string;
  titulo: string;
  arte: StaticImageData;
  href?: string;
  onClick?: () => void;
};

/**
 * Os três convites do topo do Início (tarefa 345), no lugar de Lua de hoje,
 * Seu período atual e Destaque do dia: Alma Gêmea, Meu Futuro e Seus
 * vínculos, cada um com uma frase do dia, para a pessoa ter motivo de voltar.
 * O que o plano não libera dá lugar ao convite para a leitura do dia.
 */
export function ConvitesDoDia({
  data,
  almaGemea,
  futuro,
  arteDoDia,
  onVinculos,
  onDia,
}: {
  /** Data de hoje (AAAA-MM-DD), que escolhe as frases. */
  data: string;
  almaGemea: boolean;
  futuro: boolean;
  arteDoDia?: StaticImageData | null;
  onVinculos: () => void;
  onDia: () => void;
}) {
  // "Seu dia" vem sempre primeiro (tarefa 377); com a Alma Gêmea liberada
  // para todos (tarefa 375) os quatro convites cabem no topo.
  const candidatos: (Convite | false)[] = [
    {
      tipo: 'dia',
      emoji: '✨',
      titulo: 'Seu dia',
      arte: arteDoDia ?? apoio,
      onClick: onDia,
    },
    almaGemea && {
      tipo: 'alma',
      emoji: '💞',
      titulo: 'Alma Gêmea',
      arte: coracao,
      href: '/conexoes',
    },
    futuro && {
      tipo: 'futuro',
      emoji: '🔮',
      titulo: 'Meu Futuro',
      arte: esfera,
      href: '/futuros',
    },
    {
      tipo: 'vinculos',
      emoji: '🌳',
      titulo: 'Seus vínculos',
      arte: apoio,
      onClick: onVinculos,
    },
  ];
  const convites = candidatos
    .filter((convite): convite is Convite => Boolean(convite))
    .slice(0, LIMITE_DE_CONVITES);

  return (
    <ul className={styles.convites} aria-label="Convites do dia">
      {convites.map((convite) => {
        const conteudo = (
          <>
            <span className={styles.arte} aria-hidden="true">
              <Image src={convite.arte} alt="" sizes="72px" />
            </span>
            <span className={styles.texto}>
              <strong>
                <span aria-hidden="true">{convite.emoji} </span>
                {convite.titulo}
              </strong>
              <small>{fraseDoDia(convite.tipo, data)}</small>
            </span>
            <ChevronRight aria-hidden="true" className={styles.seta} />
          </>
        );
        return (
          <li key={convite.tipo}>
            {convite.href ? (
              <Link
                href={convite.href}
                className={cn(styles.convite, styles[convite.tipo])}
              >
                {conteudo}
              </Link>
            ) : (
              // Os convites sem link abrem uma janela: Seu dia e Seus
              // vínculos (tarefa 374).
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={convite.onClick}
                className={cn(styles.convite, styles[convite.tipo])}
              >
                {conteudo}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
