'use client';

import Image from 'next/image';
import Link from 'next/link';
import ceu from '@/assets/celestial/ceu-vedico-transparente.png';
import type { PeriodoAtualNoChat } from '@/lib/chat/partes';

type Periodo = NonNullable<PeriodoAtualNoChat['mahadasha']>;

/**
 * Bloco "Seu período atual" na resposta da Lyra (tarefa 147.CHAT.03): o
 * dasha do card do painel. Datas só com a hora de nascimento informada.
 */
export function PeriodoAtualNaConversa({
  parte,
}: {
  parte: PeriodoAtualNoChat;
}) {
  const data = (iso: string) =>
    new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: parte.fuso ?? undefined,
    }).format(new Date(iso));
  const titulo = `periodo-atual-${parte.geradoEm}`;
  const quadros = (
    [
      ['Período maior · Mahadasha', parte.mahadasha],
      ['Subperíodo · Antardasha', parte.antardasha],
      ['Próximo subperíodo', parte.proxima],
    ] as const
  ).flatMap(([rotulo, p]): Array<[string, Periodo]> =>
    p ? [[rotulo, p]] : []
  );
  return (
    <section
      aria-labelledby={titulo}
      className="mt-3 min-w-0 rounded-[20px] border border-border/70 bg-foreground/[0.03] p-4"
    >
      <header className="flex items-center gap-3">
        <Image
          src={ceu}
          alt=""
          sizes="56px"
          className="size-14 shrink-0 object-contain"
        />
        <div className="min-w-0">
          <h3 id={titulo} className="text-base font-semibold text-foreground">
            {parte.mahadasha && parte.antardasha
              ? `${parte.mahadasha.nome} / ${parte.antardasha.nome}`
              : 'Seu período atual'}
          </h3>
          <p className="text-xs text-muted-foreground">
            Dasha Vimshottari, a partir do seu mapa natal.
          </p>
        </div>
      </header>

      {parte.indisponivel ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {parte.indisponivel === 'plano' ? (
            <>
              A leitura do seu período não faz parte do seu plano atual.{' '}
              <Link href="/planos" className="text-primary underline">
                Conhecer os planos
              </Link>
            </>
          ) : (
            <>
              Informe a data, a hora e a cidade de nascimento no perfil para
              calcular o seu período.{' '}
              <Link href="/profile" className="text-primary underline">
                Abrir o perfil
              </Link>
            </>
          )}
        </p>
      ) : (
        <>
          {quadros.length ? (
            <dl className="mt-3 grid gap-2 sm:grid-cols-3">
              {quadros.map(([rotulo, p]) => (
                <div
                  key={rotulo}
                  className="min-w-0 rounded-2xl bg-foreground/[0.04] px-3 py-2.5"
                >
                  <dt className="text-xs uppercase tracking-[0.1em] text-primary">
                    {rotulo}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {p.nome}
                  </dd>
                  {p.inicio ? (
                    <dd className="text-xs text-muted-foreground">
                      {p.fim
                        ? `${data(p.inicio)} a ${data(p.fim)}`
                        : `a partir de ${data(p.inicio)}`}
                    </dd>
                  ) : null}
                </div>
              ))}
            </dl>
          ) : parte.possiveis.length ? (
            <p className="mt-3 text-sm">
              <strong>Possíveis períodos hoje:</strong>{' '}
              {parte.possiveis.join(' ou ')}.
            </p>
          ) : null}
          {parte.mahadasha && !parte.mahadasha.inicio ? (
            <p className="mt-3 text-xs text-muted-foreground">
              A hora de nascimento é estimada: as datas de início e de fim são
              aproximadas e por isso não aparecem.
            </p>
          ) : null}
          {parte.leitura ? (
            <p className="mt-3 text-sm leading-relaxed">{parte.leitura}</p>
          ) : null}
          {!parte.mahadasha ? (
            <p className="mt-3 text-sm">
              <Link href="/profile" className="text-primary underline">
                Informar a hora de nascimento
              </Link>
            </p>
          ) : null}
        </>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Leitura simbólica, para reflexão. Esta leitura não se atualiza sozinha:
        é a de quando você perguntou.
      </p>
    </section>
  );
}
