'use client';

import { type FormEvent, useId, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import { ResultadoGratuito } from '@/components/landing/ResultadoGratuito';
import type { DadosDaLeitura } from '@/lib/descoberta/levar-ao-cadastro';
import type { DescobertaDoVisitante } from '@/lib/descoberta/visitante';

import { CADASTRO } from './destinos';

type Estado =
  | { fase: 'formulario'; erro: string | null }
  | { fase: 'calculando' }
  | { fase: 'resultado'; descoberta: DescobertaDoVisitante };

function hojeLocal() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

/**
 * A leitura gratuita do modo convidado (tarefas 157 e 269): nome completo e
 * data de nascimento ficam só na memória desta página, vão no corpo de um
 * POST e nunca são gravados (nada de localStorage, cookie ou URL). Sair da
 * página ou refazer a leitura apaga tudo.
 */
export function LeituraDoConvidado({
  conta,
}: {
  /** Nome e data do perfil de quem já tem conta (tarefa 282). */
  conta?: DadosDaLeitura;
} = {}) {
  const id = useId();
  const [nome, setNome] = useState(conta?.nome ?? '');
  const [data, setData] = useState(conta?.dataDeNascimento ?? '');
  const [estado, setEstado] = useState<Estado>({
    fase: 'formulario',
    erro: null,
  });

  function refazer() {
    setNome('');
    setData('');
    setEstado({ fase: 'formulario', erro: null });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEstado({ fase: 'calculando' });
    try {
      const resposta = await fetch('/api/public/descoberta', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        credentials: 'omit',
        body: JSON.stringify({ nome, dataDeNascimento: data }),
      });
      const corpo = (await resposta.json().catch(() => null)) as
        DescobertaDoVisitante | { error?: string } | null;
      if (!resposta.ok || !corpo || !('leitura' in corpo)) {
        setEstado({
          fase: 'formulario',
          erro:
            (corpo && 'error' in corpo && corpo.error) ||
            'Não foi possível calcular a leitura agora. Tente novamente.',
        });
        return;
      }
      setEstado({ fase: 'resultado', descoberta: corpo });
    } catch {
      setEstado({
        fase: 'formulario',
        erro: 'Sem conexão com a Lyra. Confira a internet e tente novamente.',
      });
    }
  }

  if (estado.fase === 'resultado') {
    return (
      <ResultadoGratuito
        descoberta={estado.descoberta}
        visitante={{ nome, dataDeNascimento: data }}
        destinoDaAssinatura={conta ? '/planos' : CADASTRO}
        comConta={Boolean(conta)}
        classeDoBotaoPrincipal={buttonVariants({ size: 'lg' })}
        aoRefazer={refazer}
      />
    );
  }

  return (
    <form className="grid gap-4" onSubmit={enviar}>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-nome`} className="font-medium">
          Nome completo
        </label>
        <input
          id={`${id}-nome`}
          name="nome"
          autoComplete="name"
          required
          maxLength={120}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="min-h-11 rounded-md border border-input bg-background px-3"
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-data`} className="font-medium">
          Data de nascimento
        </label>
        <input
          id={`${id}-data`}
          name="dataDeNascimento"
          type="date"
          required
          min="1900-01-01"
          max={hojeLocal()}
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="min-h-11 rounded-md border border-input bg-background px-3"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {conta
          ? 'Usamos o nome e a data do seu perfil só para esta leitura.'
          : 'Para quem tem 13 anos ou mais. Seu nome e sua data servem só para esta leitura e não são gravados.'}
      </p>
      {estado.fase === 'formulario' && estado.erro ? (
        <p role="alert" className="text-sm text-destructive">
          {estado.erro}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        disabled={estado.fase === 'calculando' || !nome || !data}
      >
        {estado.fase === 'calculando' ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Sparkles aria-hidden="true" />
        )}
        {estado.fase === 'calculando' ? 'Lendo o seu céu…' : 'Ver meu signo'}
      </Button>
    </form>
  );
}
