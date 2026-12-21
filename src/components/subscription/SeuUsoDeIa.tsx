'use client';

import { useCallback, useState } from 'react';
import { Coins, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { useKeyedResource } from '@/hooks/use-keyed-resource';
import { buscarJson } from '@/lib/http/transporte';
import type { PacoteDeTokens, SituacaoDosTokens } from '@/lib/tokens/servico';

import estilo from './SeuUsoDeIa.module.css';

interface Uso {
  mes: string;
  chamadas: number;
  tokensEntrada: number;
  tokensSaida: number;
  chamadasLocais: number;
}

const inteiro = new Intl.NumberFormat('pt-BR');

interface Tokens {
  situacao: SituacaoDosTokens;
  pacotes: PacoteDeTokens[];
}

function preco(p: PacoteDeTokens) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: p.moeda,
  }).format(p.precoCentavos / 100);
}

/** Emoji do pacote pelo nome (Lua, Sol, Estrela); os outros ganham brilho. */
function emojiDoPacote(nome: string) {
  const n = nome.toLocaleLowerCase('pt-BR');
  if (n.includes('lua')) return '🌙';
  if (n.includes('sol')) return '☀️';
  if (n.includes('estrela')) return '🌟';
  return '✨';
}

/** Pacotes de tokens da Lyra à venda: abre o checkout da Stripe (tarefa 389). */
function ComprarTokens({ pacotes }: { pacotes: PacoteDeTokens[] }) {
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const comprar = async (pacote: PacoteDeTokens) => {
    setAbrindo(pacote.id);
    const resposta = await buscarJson('/api/billing/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pacoteId: pacote.id }),
    });
    if (resposta.ok) {
      window.location.assign((resposta.corpo as { url: string }).url);
      return;
    }
    setAbrindo(null);
    toast.error(resposta.falha.message);
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className={estilo.comprar}>
          <Coins aria-hidden="true" />
          Comprar tokens
        </Button>
      </DialogTrigger>
      <DialogContent className={estilo.dialogo}>
        <DialogHeader>
          <DialogTitle>💰 Tokens da Lyra</DialogTitle>
          <DialogDescription>
            Os tokens comprados não vencem e passam a valer quando o limite do
            seu plano no mês acaba. O pagamento é feito na Stripe.
          </DialogDescription>
        </DialogHeader>
        <ul className={estilo.pacotes}>
          {pacotes.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={estilo.pacote}
                disabled={abrindo !== null}
                onClick={() => void comprar(p)}
              >
                <span aria-hidden="true" className={estilo.moeda}>
                  {emojiDoPacote(p.nome)}
                </span>
                <span className={estilo.pacoteNome}>{p.nome}</span>
                <span className={estilo.pacoteTokens}>
                  {inteiro.format(p.tokens)} tokens
                </span>
                <span className={estilo.pacotePreco}>
                  {abrindo === p.id ? 'Abrindo…' : preco(p)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Limite do plano, uso do mês e saldo comprado. */
function SeusTokens({ dados }: { dados: Tokens }) {
  const { situacao, pacotes } = dados;
  if (situacao.ilimitado) return null;
  const limite = situacao.limiteDoPlano;
  const usadoDoPlano =
    limite === null ? null : Math.min(situacao.usadosNoMes, limite);
  const porcentagem =
    limite === null || limite === 0
      ? 100
      : Math.round(((usadoDoPlano ?? 0) / limite) * 100);
  return (
    <section className={estilo.tokens} aria-labelledby="seus-tokens">
      <div className={estilo.tokensTopo}>
        <h3 id="seus-tokens" className={estilo.tokensTitulo}>
          <span aria-hidden="true">💰</span> Tokens da Lyra
        </h3>
        {pacotes.length ? <ComprarTokens pacotes={pacotes} /> : null}
      </div>
      {limite === null ? (
        <p className={estilo.tokensTexto}>
          Seu plano não tem limite de tokens neste mês.
        </p>
      ) : (
        <>
          <p className={estilo.tokensTexto}>
            {inteiro.format(usadoDoPlano ?? 0)} de {inteiro.format(limite)}{' '}
            tokens do plano usados neste mês
          </p>
          <div
            role="progressbar"
            aria-label="Tokens do plano usados neste mês"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentagem}
            className={estilo.barra}
          >
            <span style={{ width: `${porcentagem}%` }} />
          </div>
        </>
      )}
      <p className={estilo.saldo}>
        <Coins aria-hidden="true" />
        Saldo comprado:{' '}
        <strong>{inteiro.format(situacao.saldoComprado)}</strong> tokens
      </p>
      {!situacao.disponivel && (
        <p role="status" className={estilo.esgotado}>
          Os tokens do plano acabaram neste mês. Compre um pacote para seguir
          conversando com a Lyra agora.
        </p>
      )}
    </section>
  );
}

/**
 * Uso de IA da própria conta no mês (tarefa 163). Os dois valores de
 * contribuição têm o mesmo limite; aqui a pessoa vê quanto já usou.
 */
export function SeuUsoDeIa() {
  const { session } = useAuth();
  const pedir = useCallback(async () => {
    const resposta = await buscarJson('/api/account/uso-de-ia', {
      cache: 'no-store',
    });
    if (!resposta.ok) throw new Error(resposta.falha.message);
    return resposta.corpo as Uso;
  }, []);
  const { data } = useKeyedResource<Uso | null>(
    session ? `meu-uso-ia:${session.user.id}` : null,
    pedir,
    () => undefined,
    null
  );
  const pedirTokens = useCallback(async () => {
    const resposta = await buscarJson('/api/account/tokens', {
      cache: 'no-store',
    });
    if (!resposta.ok) throw new Error(resposta.falha.message);
    return resposta.corpo as Tokens;
  }, []);
  const { data: tokens } = useKeyedResource<Tokens | null>(
    session ? `meus-tokens:${session.user.id}` : null,
    pedirTokens,
    () => undefined,
    null
  );
  if (!data) return null;
  const [ano, mes] = data.mes.split('-');
  return (
    <Card className={estilo.cartao}>
      <CardHeader>
        <CardTitle className={estilo.titulo}>
          <Sparkles aria-hidden="true" className="size-5" />
          Seu uso de IA em {mes}/{ano}
        </CardTitle>
        <CardDescription>
          O limite é o mesmo nos dois valores de contribuição. Respostas da Lyra
          sem modelo de IA não entram nesta conta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className={estilo.numeros}>
          <div>
            <dt className="text-sm text-muted-foreground">
              Respostas de modelos
            </dt>
            <dd className="font-semibold tabular-nums">
              {inteiro.format(data.chamadas)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Tokens lidos</dt>
            <dd className="font-semibold tabular-nums">
              {inteiro.format(data.tokensEntrada)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Tokens escritos</dt>
            <dd className="font-semibold tabular-nums">
              {inteiro.format(data.tokensSaida)}
            </dd>
          </div>
        </dl>
        {data.chamadasLocais ? (
          <p className={estilo.local}>
            <ShieldCheck aria-hidden="true" />
            {inteiro.format(data.chamadasLocais)} dessas respostas vieram de
            modelos que rodam no servidor da Lyra, sem enviar seus dados para
            fora.
          </p>
        ) : null}
        {tokens ? <SeusTokens dados={tokens} /> : null}
      </CardContent>
    </Card>
  );
}
