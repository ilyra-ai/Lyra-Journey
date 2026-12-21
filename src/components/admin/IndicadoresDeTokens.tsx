'use client';

import * as React from 'react';
import { Coins } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import type { IndicadoresDeTokens as Indicadores } from '@/lib/tokens/servico';

import { dinheiro } from './GestaoDeTokens';

const INTEIRO = new Intl.NumberFormat('pt-BR');
const COMPACTO = new Intl.NumberFormat('pt-BR', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function Indicador({
  emoji,
  titulo,
  valor,
  detalhe,
}: {
  emoji: string;
  titulo: string;
  valor: string;
  detalhe: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border bg-card/60 p-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden>{emoji}</span>
        {titulo}
      </p>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
        {valor}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{detalhe}</p>
    </div>
  );
}

/** KPIs dos tokens da Lyra no faturamento (tarefa 389). */
export function IndicadoresDeTokens() {
  const [mes, setMes] = React.useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [dados, setDados] = React.useState<Indicadores | null>(null);
  const [erro, setErro] = React.useState('');

  React.useEffect(() => {
    if (!/^\d{4}-\d{2}$/.test(mes)) return;
    let ativo = true;
    fetch(`/api/admin/tokens/indicadores?mes=${mes}`, { cache: 'no-store' })
      .then(async (r) => {
        const corpo = await r.json().catch(() => null);
        if (!r.ok)
          throw new Error(
            typeof corpo?.error === 'string'
              ? corpo.error
              : 'Não foi possível ler os indicadores de tokens.'
          );
        return corpo as Indicadores;
      })
      .then((novo) => {
        if (!ativo) return;
        setErro('');
        setDados(novo);
      })
      .catch((e: unknown) => {
        if (ativo)
          setErro(e instanceof Error ? e.message : 'Falha ao carregar.');
      });
    return () => {
      ativo = false;
    };
  }, [mes]);

  const receita = dados?.receita.length
    ? dados.receita.map((r) => dinheiro(r.centavos, r.moeda)).join(' · ')
    : dinheiro(0, 'BRL');

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Coins aria-hidden className="size-5 text-primary" />
            Tokens da Lyra
          </CardTitle>
          <CardDescription>
            Consumo do motor da Lyra e venda de pacotes de tokens no mês.
          </CardDescription>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tokens-mes">Mês</Label>
          <Input
            id="tokens-mes"
            type="month"
            className="w-44"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent>
        {erro ? (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        ) : !dados ? (
          <Skeleton className="h-28 w-full" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Indicador
              emoji="⚡"
              titulo="Tokens consumidos"
              valor={COMPACTO.format(dados.consumidos)}
              detalhe={`${INTEIRO.format(dados.consumidos)} tokens · ${INTEIRO.format(dados.contasQueUsaram)} contas`}
            />
            <Indicador
              emoji="🚦"
              titulo="Contas acima do limite"
              valor={INTEIRO.format(dados.contasAcimaDoLimite)}
              detalhe="Passaram do limite do plano no mês"
            />
            <Indicador
              emoji="💰"
              titulo="Tokens vendidos"
              valor={COMPACTO.format(dados.vendidos)}
              detalhe={`${INTEIRO.format(dados.comprasPagas)} compras de pacote pagas`}
            />
            <Indicador
              emoji="💸"
              titulo="Receita com tokens"
              valor={receita}
              detalhe="Pacotes pagos no mês"
            />
            <Indicador
              emoji="👛"
              titulo="Saldo comprado em aberto"
              valor={COMPACTO.format(dados.saldoEmAberto)}
              detalhe="Tokens comprados ainda não usados (hoje)"
            />
            <Indicador
              emoji="🧭"
              titulo="Compras por origem"
              valor={`${INTEIRO.format(dados.comprasPorOrigem.plano)} · ${INTEIRO.format(dados.comprasPorOrigem.tokens)}`}
              detalhe="Plano (faturas pagas) · Tokens (pacotes)"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
