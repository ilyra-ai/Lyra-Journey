'use client';

import { useCallback } from 'react';

import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { buscarJson } from '@/lib/http/transporte';
import type {
  EstadoDoDia,
  SequenciaDeDias as Sequencia,
} from '@/lib/presenca/sequencia';
import { cn } from '@/lib/utils';

import styles from './SequenciaDeDias.module.css';

const DIA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  timeZone: 'UTC',
});
const ROTULO: Record<EstadoDoDia, string> = {
  aberto: 'com a Lyra',
  pausa: 'pausa',
  vazio: 'sem leitura',
};
const MARCA: Record<EstadoDoDia, string> = {
  aberto: '🌕',
  pausa: '🌙',
  vazio: '',
};
const registrarErro = (erro: unknown) =>
  console.error('Falha ao contar os dias com a Lyra:', erro);

function explicacao(sequencia: Sequencia) {
  if (sequencia.pausaUsada)
    return 'Sua pausa cuidou do dia em que você não veio. A sequência continua.';
  return 'Precisou faltar um dia? Tudo bem: a cada 7 dias, uma pausa mantém a sua sequência.';
}

/** "N dias seguidos com a Lyra" no painel (tarefa 259). */
export function SequenciaDeDias({ data }: { data: string }) {
  const abrir = useCallback(async () => {
    const resposta = await buscarJson('/api/astrologia/painel/presenca', {
      method: 'POST',
    });
    if (!resposta.ok) throw new Error(resposta.falha.message);
    return resposta.corpo as Sequencia;
  }, []);
  // A data na chave conta o novo dia quando a leitura vira à meia-noite.
  const { data: sequencia } = useKeyedResource<Sequencia | null>(
    data,
    abrir,
    registrarErro,
    null
  );
  if (!sequencia || sequencia.dias < 1) return null;
  return (
    <div className={styles.sequencia}>
      <div className={styles.texto}>
        <strong>
          {sequencia.dias === 1
            ? 'Seu primeiro dia com a Lyra'
            : `${sequencia.dias} dias seguidos com a Lyra`}
        </strong>
        <p>{explicacao(sequencia)}</p>
      </div>
      <ol className={styles.semana} aria-label="Seus últimos 7 dias">
        {sequencia.semana.map((dia) => {
          const nome = DIA.format(new Date(`${dia.data}T12:00:00Z`)).replace(
            '.',
            ''
          );
          return (
            <li key={dia.data}>
              <span
                className={cn(styles.marca, styles[dia.estado])}
                aria-hidden="true"
              >
                {MARCA[dia.estado]}
              </span>
              <span>
                {nome}
                <span className="sr-only">: {ROTULO[dia.estado]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
