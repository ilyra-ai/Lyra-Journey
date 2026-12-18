'use client';

import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ProximosDiasNoChat } from '@/lib/chat/partes';
import { cn } from '@/lib/utils';

const formatar = (data: string, opcoes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('pt-BR', { ...opcoes, timeZone: 'UTC' }).format(
    new Date(`${data}T12:00:00Z`)
  );

const hora = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

/**
 * Bloco "Seus próximos 7 dias" na resposta da Lyra (tarefa 147.CHAT.03).
 * Abas por dia, como cápsulas; cada dia mostra o tema, a Lua e o resumo dos
 * três mapas, com o mesmo cálculo da linha temporal do painel. O estado da
 * aba é só desta mensagem.
 */
export function ProximosDiasNaConversa({
  parte,
}: {
  parte: ProximosDiasNoChat;
}) {
  const aviso =
    parte.indisponivel === 'plano'
      ? 'A leitura dos próximos dias não faz parte do seu plano atual.'
      : parte.indisponivel === 'sem-local'
        ? 'Informe sua cidade no perfil para calcular os próximos dias.'
        : null;
  return (
    <section
      aria-labelledby={`proximos-dias-${parte.geradoEm}`}
      className="mt-3 min-w-0 rounded-[20px] border border-border/70 bg-foreground/[0.03] p-4"
    >
      <header className="flex items-start gap-2.5">
        <CalendarDays
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-primary"
        />
        <div className="min-w-0">
          <h3
            id={`proximos-dias-${parte.geradoEm}`}
            className="text-base font-semibold text-foreground"
          >
            Seus próximos 7 dias
          </h3>
          <p className="text-xs text-muted-foreground">
            Calculado com os seus dados às {hora(parte.geradoEm)}
            {parte.fuso ? ` · fuso ${parte.fuso}` : ''}. Leitura simbólica, para
            reflexão.
          </p>
        </div>
      </header>

      {aviso ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {aviso}{' '}
          {parte.indisponivel === 'plano' ? (
            <Link href="/planos" className="text-primary underline">
              Conhecer os planos
            </Link>
          ) : (
            <Link href="/profile" className="text-primary underline">
              Abrir o perfil
            </Link>
          )}
        </p>
      ) : (
        <Tabs defaultValue={parte.dias[0]?.data} className="mt-3">
          <TabsList
            aria-label="Escolha o dia"
            className="flex h-auto w-full justify-start gap-1.5 overflow-x-auto bg-transparent p-0 [scrollbar-width:thin]"
          >
            {parte.dias.map((dia, indice) => (
              <TabsTrigger
                key={dia.data}
                value={dia.data}
                className={cn(
                  'shrink-0 rounded-full border border-border px-3 text-xs',
                  'data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none'
                )}
              >
                {indice === 0
                  ? 'Hoje'
                  : formatar(dia.data, {
                      weekday: 'short',
                      day: 'numeric',
                    })}
              </TabsTrigger>
            ))}
          </TabsList>
          {parte.dias.map((dia) => (
            <TabsContent
              key={dia.data}
              value={dia.data}
              className="mt-3 space-y-3 text-sm leading-relaxed"
            >
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  {formatar(dia.data, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </p>
                {dia.tema ? (
                  <p className="text-base font-medium text-foreground">
                    {dia.tema}
                  </p>
                ) : null}
                {dia.lua ? (
                  <p className="text-muted-foreground">{dia.lua}</p>
                ) : null}
              </div>
              {dia.erro ? <p role="alert">{dia.erro}</p> : null}
              {dia.sentido ? <p>{dia.sentido}</p> : null}
              {dia.conselho ? (
                <p>
                  <strong>Para viver o dia:</strong> {dia.conselho}.
                </p>
              ) : null}
              {dia.mapas.length ? (
                <div className="grid gap-2">
                  {dia.mapas.map((mapa) => (
                    <section
                      key={mapa.id}
                      className="rounded-2xl bg-foreground/[0.04] px-3.5 py-3"
                    >
                      <h4 className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                        {mapa.nome}
                      </h4>
                      <p className="mt-1">{mapa.resumo}</p>
                    </section>
                  ))}
                </div>
              ) : parte.faltaNascimento ? (
                <p className="text-muted-foreground">
                  Complete os dados de nascimento no perfil para os três mapas
                  pessoais.
                </p>
              ) : null}
            </TabsContent>
          ))}
        </Tabs>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Esta leitura não se atualiza sozinha: é a de quando você perguntou.
      </p>
    </section>
  );
}
