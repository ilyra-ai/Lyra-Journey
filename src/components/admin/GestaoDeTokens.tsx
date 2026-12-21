'use client';

import * as React from 'react';
import {
  Coins,
  Gauge,
  Package,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type {
  CompraListada,
  PacoteDeTokens,
  PainelDeTokens,
} from '@/lib/tokens/servico';

const INTEIRO = new Intl.NumberFormat('pt-BR');
const DATA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function dinheiro(centavos: number | null, moeda: string | null) {
  if (centavos === null || !moeda) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: moeda,
  }).format(centavos / 100);
}

async function enviar<T>(
  url: string,
  metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  corpo?: unknown
): Promise<T> {
  const r = await fetch(url, {
    method: metodo,
    cache: 'no-store',
    ...(corpo === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo),
        }),
  });
  const dados = await r.json().catch(() => null);
  if (!r.ok)
    throw new Error(
      typeof dados?.error === 'string'
        ? dados.error
        : 'Não foi possível concluir a ação.'
    );
  return dados as T;
}

function numeroDoCampo(valor: string) {
  const limpo = valor.replace(/\D/g, '');
  return limpo ? Number(limpo) : null;
}

/** Selo da origem da compra: plano (assinatura) ou pacote de tokens. */
export function SeloDaOrigem({ origem }: { origem: CompraListada['origem'] }) {
  return origem === 'tokens' ? (
    <Badge className="gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-300">
      <span aria-hidden>💰</span> Tokens
    </Badge>
  ) : (
    <Badge variant="secondary" className="gap-1">
      <span aria-hidden>✨</span> Plano
    </Badge>
  );
}

const PACOTE_VAZIO = {
  nome: '',
  tokens: '',
  preco: '',
  ativo: true,
};

/**
 * Gestão dos tokens da Lyra (tarefa 389): limite mensal de cada plano,
 * pacotes à venda, ajuste manual de saldo, saldos comprados e compras com a
 * origem (plano ou tokens).
 */
export function GestaoDeTokens() {
  const [painel, setPainel] = React.useState<PainelDeTokens | null>(null);
  const [erro, setErro] = React.useState('');
  const [ocupado, setOcupado] = React.useState(false);
  const [limites, setLimites] = React.useState<Record<string, string>>({});
  const [pacote, setPacote] = React.useState(PACOTE_VAZIO);
  const [editando, setEditando] = React.useState<string | null>(null);
  const [ajuste, setAjuste] = React.useState({
    email: '',
    tokens: '',
    motivo: '',
  });

  const aplicar = React.useCallback((novo: PainelDeTokens) => {
    setPainel(novo);
    setLimites(
      Object.fromEntries(
        novo.planos.map((p) => [
          p.id,
          p.tokensMensais === null ? '' : String(p.tokensMensais),
        ])
      )
    );
  }, []);

  React.useEffect(() => {
    let ativo = true;
    enviar<PainelDeTokens>('/api/admin/tokens', 'GET')
      .then((novo) => {
        if (ativo) aplicar(novo);
      })
      .catch((e: unknown) => {
        if (ativo)
          setErro(e instanceof Error ? e.message : 'Falha ao carregar.');
      });
    return () => {
      ativo = false;
    };
  }, [aplicar]);

  const executar = async (
    acao: () => Promise<PainelDeTokens>,
    sucesso: string
  ) => {
    setOcupado(true);
    try {
      aplicar(await acao());
      toast.success(sucesso);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Ação não concluída.');
      return false;
    } finally {
      setOcupado(false);
    }
  };

  if (erro)
    return (
      <p role="alert" className="text-sm text-destructive">
        {erro}
      </p>
    );
  if (!painel) return <Skeleton className="h-64 w-full" />;

  const salvarLimite = (planoId: string) =>
    executar(
      () =>
        enviar('/api/admin/tokens', 'PATCH', {
          planoId,
          tokensMensais: numeroDoCampo(limites[planoId] ?? ''),
        }),
      'Limite do plano salvo.'
    );

  const salvarPacote = async (evento: React.FormEvent) => {
    evento.preventDefault();
    const tokens = numeroDoCampo(pacote.tokens);
    const preco = Math.round(
      Number(pacote.preco.replace(/\./g, '').replace(',', '.')) * 100
    );
    if (!tokens || !Number.isFinite(preco) || preco <= 0) {
      toast.error('Informe os tokens e o preço do pacote.');
      return;
    }
    const corpo = {
      nome: pacote.nome,
      tokens,
      precoCentavos: preco,
      moeda: 'BRL',
      ativo: pacote.ativo,
      ordem: 0,
    };
    const ok = await executar(
      () =>
        editando
          ? enviar(`/api/admin/tokens/pacotes/${editando}`, 'PUT', corpo)
          : enviar('/api/admin/tokens/pacotes', 'POST', corpo),
      editando ? 'Pacote atualizado.' : 'Pacote cadastrado.'
    );
    if (ok) {
      setPacote(PACOTE_VAZIO);
      setEditando(null);
    }
  };

  const editar = (p: PacoteDeTokens) => {
    setEditando(p.id);
    setPacote({
      nome: p.nome,
      tokens: String(p.tokens),
      preco: (p.precoCentavos / 100).toFixed(2).replace('.', ','),
      ativo: p.ativo,
    });
  };

  const ajustar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    const tokens = Number(ajuste.tokens.replace(/[^\d-]/g, ''));
    if (!Number.isInteger(tokens) || tokens === 0) {
      toast.error('Informe quantos tokens creditar (+) ou debitar (−).');
      return;
    }
    const ok = await executar(async () => {
      const r = await enviar<{ painel: PainelDeTokens }>(
        '/api/admin/tokens/ajustes',
        'POST',
        { email: ajuste.email, tokens, motivo: ajuste.motivo }
      );
      return r.painel;
    }, 'Saldo ajustado.');
    if (ok) setAjuste({ email: '', tokens: '', motivo: '' });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge aria-hidden className="size-5 text-primary" />
            <span aria-hidden>📊</span> Limite de tokens por plano
          </CardTitle>
          <CardDescription>
            Tokens do motor da Lyra que cada plano dá por mês (entrada + saída
            de cada resposta). Deixe vazio para o plano não ter limite. Quando o
            limite acaba, a pessoa usa os tokens que comprou.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plano</TableHead>
                <TableHead>Tokens por mês</TableHead>
                <TableHead className="sr-only">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {painel.planos.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.nome}
                    {!p.ativo && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        (inativo)
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Input
                      inputMode="numeric"
                      aria-label={`Tokens por mês do plano ${p.nome}`}
                      placeholder="Sem limite"
                      className="max-w-48"
                      value={limites[p.id] ?? ''}
                      onChange={(e) =>
                        setLimites((atual) => ({
                          ...atual,
                          [p.id]: e.target.value,
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={ocupado}
                      onClick={() => void salvarLimite(p.id)}
                    >
                      Salvar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package aria-hidden className="size-5 text-primary" />
            <span aria-hidden>💰</span> Pacotes de tokens à venda
          </CardTitle>
          <CardDescription>
            O preço vai direto para o checkout da Stripe. Apagar um pacote não
            muda as compras já feitas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {painel.pacotes.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {painel.pacotes.map((p) => (
                <li
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-xl border bg-card/60 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {p.nome}
                      {!p.ativo && (
                        <Badge variant="outline" className="ml-2">
                          Pausado
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm tabular-nums text-muted-foreground">
                      {INTEIRO.format(p.tokens)} tokens ·{' '}
                      {dinheiro(p.precoCentavos, p.moeda)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Editar o pacote ${p.nome}`}
                      onClick={() => editar(p)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Apagar o pacote ${p.nome}`}
                      disabled={ocupado}
                      onClick={() =>
                        void executar(
                          () =>
                            enviar(
                              `/api/admin/tokens/pacotes/${p.id}`,
                              'DELETE'
                            ),
                          'Pacote apagado.'
                        )
                      }
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum pacote cadastrado: a compra de tokens fica escondida até o
              primeiro pacote.
            </p>
          )}
          <form
            onSubmit={salvarPacote}
            className="grid gap-3 rounded-xl border border-dashed p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto_auto] lg:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="pacote-nome">Nome</Label>
              <Input
                id="pacote-nome"
                required
                minLength={2}
                maxLength={80}
                placeholder="Ex.: Pacote Lua"
                value={pacote.nome}
                onChange={(e) => setPacote({ ...pacote, nome: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pacote-tokens">Tokens</Label>
              <Input
                id="pacote-tokens"
                required
                inputMode="numeric"
                placeholder="Ex.: 500000"
                value={pacote.tokens}
                onChange={(e) =>
                  setPacote({ ...pacote, tokens: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pacote-preco">Preço (R$)</Label>
              <Input
                id="pacote-preco"
                required
                inputMode="decimal"
                placeholder="Ex.: 19,90"
                value={pacote.preco}
                onChange={(e) =>
                  setPacote({ ...pacote, preco: e.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-2 pb-2">
              <Switch
                id="pacote-ativo"
                checked={pacote.ativo}
                onCheckedChange={(ativo) => setPacote({ ...pacote, ativo })}
              />
              <Label htmlFor="pacote-ativo">À venda</Label>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={ocupado}>
                <Plus aria-hidden />
                {editando ? 'Salvar pacote' : 'Cadastrar'}
              </Button>
              {editando && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditando(null);
                    setPacote(PACOTE_VAZIO);
                  }}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet aria-hidden className="size-5 text-primary" />
              <span aria-hidden>👛</span> Ajustar saldo comprado
            </CardTitle>
            <CardDescription>
              Crédito (+) ou débito (−) manual, com motivo no extrato da conta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={ajustar} className="grid gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ajuste-email">E-mail da conta</Label>
                <Input
                  id="ajuste-email"
                  type="email"
                  required
                  autoComplete="off"
                  value={ajuste.email}
                  onChange={(e) =>
                    setAjuste({ ...ajuste, email: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <div className="space-y-1.5">
                  <Label htmlFor="ajuste-tokens">Tokens (+ ou −)</Label>
                  <Input
                    id="ajuste-tokens"
                    required
                    inputMode="numeric"
                    placeholder="Ex.: 100000 ou -5000"
                    value={ajuste.tokens}
                    onChange={(e) =>
                      setAjuste({ ...ajuste, tokens: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ajuste-motivo">Motivo</Label>
                  <Input
                    id="ajuste-motivo"
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="Ex.: cortesia por instabilidade"
                    value={ajuste.motivo}
                    onChange={(e) =>
                      setAjuste({ ...ajuste, motivo: e.target.value })
                    }
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={ocupado}
                className="justify-self-start"
              >
                <Coins aria-hidden /> Ajustar saldo
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins aria-hidden className="size-5 text-primary" />
              <span aria-hidden>🏦</span> Saldos comprados
            </CardTitle>
            <CardDescription>
              Contas com tokens comprados ainda não usados (as 50 maiores).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {painel.saldos.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Conta</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {painel.saldos.map((s) => (
                    <TableRow key={s.email}>
                      <TableCell className="max-w-56 truncate">
                        {s.email}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {INTEIRO.format(s.saldo)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nenhuma conta com saldo comprado.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt aria-hidden className="size-5 text-primary" />
            <span aria-hidden>🧾</span> Compras recentes
          </CardTitle>
          <CardDescription>
            A origem mostra se a compra veio de plano (assinatura) ou de pacote
            de tokens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {painel.compras.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Origem</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Conta</TableHead>
                  <TableHead className="text-right">Tokens</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {painel.compras.map((c) => (
                  <TableRow key={`${c.origem}-${c.referencia}`}>
                    <TableCell>
                      <SeloDaOrigem origem={c.origem} />
                    </TableCell>
                    <TableCell>
                      {c.descricao}
                      {c.ambiente === 'test' && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (teste)
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-48 truncate">
                      {c.conta ?? '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.tokens === null ? '—' : INTEIRO.format(c.tokens)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {dinheiro(c.valorCentavos, c.moeda)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {c.data ? DATA.format(new Date(c.data)) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma compra paga ainda.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
