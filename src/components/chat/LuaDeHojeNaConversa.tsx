'use client';

import Image from 'next/image';
import Link from 'next/link';
import lua from '@/assets/celestial/lua-transparente.png';
import type { LuaDeHojeNoChat } from '@/lib/chat/partes';

const hora = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

const dataLonga = (data: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${data}T12:00:00Z`));

/**
 * Bloco "Lua de hoje" na resposta da Lyra (tarefa 147.CHAT.03): fase,
 * signo, tithi e nakshatra com até quando valem, e a casa da Lua a partir
 * da Lua natal. O mesmo dia do card "Lua de hoje" do painel.
 */
export function LuaDeHojeNaConversa({ parte }: { parte: LuaDeHojeNoChat }) {
  const { dia } = parte;
  const titulo = `lua-de-hoje-${parte.geradoEm}`;
  return (
    <section
      aria-labelledby={titulo}
      className="mt-3 min-w-0 rounded-[20px] border border-border/70 bg-foreground/[0.03] p-4"
    >
      <header className="flex items-center gap-3">
        <Image
          src={lua}
          alt=""
          sizes="56px"
          className="size-14 shrink-0 object-contain"
        />
        <div className="min-w-0">
          <h3 id={titulo} className="text-base font-semibold text-foreground">
            {dia
              ? `Lua ${dia.fase.toLowerCase()} em ${dia.signo}`
              : 'Lua de hoje'}
          </h3>
          <p className="text-xs text-muted-foreground">
            {dia
              ? `${dataLonga(dia.data)} · ${dia.local} · fuso ${dia.fuso}`
              : `Consultado às ${hora(parte.geradoEm)}`}
          </p>
        </div>
      </header>

      {!dia ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {parte.indisponivel === 'plano' ? (
            <>
              A leitura da Lua de hoje não faz parte do seu plano atual.{' '}
              <Link href="/planos" className="text-primary underline">
                Conhecer os planos
              </Link>
            </>
          ) : (
            <>
              Informe sua cidade no perfil para calcular a Lua de hoje.{' '}
              <Link href="/profile" className="text-primary underline">
                Abrir o perfil
              </Link>
            </>
          )}
        </p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {(
              [
                // Pela regra védica, o dia leva o tithi e o nakshatra do
                // nascer do sol, mesmo depois de terminarem.
                [
                  'Tithi',
                  dia.tithi.nome,
                  `do nascer do sol até ${dia.tithi.ate}`,
                ],
                [
                  'Nakshatra',
                  dia.nakshatra.nome,
                  `do nascer do sol até ${dia.nakshatra.ate}`,
                ],
                ['Quinzena', dia.paksha, dia.fase],
                ['Sol', `${dia.nascerDoSol} – ${dia.porDoSol}`, 'nascer e pôr'],
              ] as const
            ).map(([rotulo, valor, detalhe]) => (
              <div
                key={rotulo}
                className="min-w-0 rounded-2xl bg-foreground/[0.04] px-3 py-2.5"
              >
                <dt className="text-xs uppercase tracking-[0.1em] text-primary">
                  {rotulo}
                </dt>
                <dd className="mt-0.5 break-words font-medium text-foreground">
                  {valor}
                </dd>
                <dd className="text-xs text-muted-foreground">{detalhe}</dd>
              </div>
            ))}
          </dl>
          {dia.pessoal ? (
            <div className="mt-3 space-y-2 text-sm leading-relaxed">
              <p>
                <strong>Para você:</strong> a Lua passa pela casa{' '}
                {dia.pessoal.casa} a partir da sua Lua natal.
                {dia.pessoal.chandrashtama
                  ? ' Esse trânsito pede mais cautela e espaço para rever suas escolhas.'
                  : ''}
              </p>
              {dia.pessoal.sentido ? <p>{dia.pessoal.sentido}</p> : null}
              {dia.pessoal.conselho ? (
                <p>
                  <strong>Para viver o dia:</strong> {dia.pessoal.conselho}.
                </p>
              ) : null}
            </div>
          ) : dia.faltaHora ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Sem a hora de nascimento, a leitura pessoal da Lua de hoje não é
              única. Informe a hora no perfil para vê-la.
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
