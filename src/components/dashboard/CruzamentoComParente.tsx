'use client';

import { useEffect, useId, useState } from 'react';
import { LoaderCircle, LockKeyhole, Trash2 } from 'lucide-react';

import {
  SeletorDeCidade,
  type CidadeEscolhida,
} from '@/components/geo/SeletorDeCidade';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { buscarJson } from '@/lib/http/transporte';
import type { IdDoVinculo } from '@/lib/lyra/vinculos-familiares';
import type {
  ResultadoDoCruzamento,
  TemaNoCruzamento,
} from '@/lib/parentesco/cruzamento';
import type { DadosDoParenteNaTela } from '@/lib/parentesco/dados-do-parente';
import type { SituacaoDoCruzamento } from '@/lib/parentesco/leitura-do-parente';
import { cn } from '@/lib/utils';

interface Resposta {
  dados: DadosDoParenteNaTela | null;
  cruzamento: SituacaoDoCruzamento;
}

interface Formulario {
  nome: string;
  data: string;
  hora: string;
  cidade: CidadeEscolhida | null;
}

const VAZIO: Formulario = { nome: '', data: '', hora: '', cidade: null };

function doServidor(dados: DadosDoParenteNaTela | null): Formulario {
  if (!dados) return VAZIO;
  return {
    nome: dados.nome ?? '',
    data: dados.data ?? '',
    hora: dados.hora ?? '',
    cidade: dados.cidade,
  };
}

function rota(vinculo: IdDoVinculo) {
  return `/api/parentesco/${encodeURIComponent(vinculo)}`;
}

/** Um tema do cruzamento: o que aparece, Freud, Jung e o que fazer. */
function Tema({
  tema,
  natureza,
}: {
  tema: TemaNoCruzamento;
  natureza: 'atrito' | 'apoio';
}) {
  return (
    <article
      className={cn(
        'space-y-3 rounded-2xl border p-4',
        natureza === 'atrito'
          ? 'border-[color-mix(in_srgb,var(--tom-atrito,#b5452a)_35%,transparent)] bg-[color-mix(in_srgb,var(--tom-atrito,#b5452a)_7%,transparent)]'
          : 'border-[color-mix(in_srgb,var(--tom-apoio,#2f8a5f)_35%,transparent)] bg-[color-mix(in_srgb,var(--tom-apoio,#2f8a5f)_7%,transparent)]'
      )}
    >
      <h4 className="flex items-center gap-2 text-base font-semibold text-foreground">
        <span aria-hidden="true">{tema.emoji}</span>
        {tema.titulo}
      </h4>
      <p className="text-sm leading-6 text-foreground/90">{tema.texto}</p>
      {natureza === 'atrito' ? (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-card/80 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                O olhar de Freud
              </p>
              <p className="mt-1 text-sm leading-6 text-foreground/90">
                {tema.freud}
              </p>
            </div>
            <div className="rounded-xl bg-card/80 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                O olhar de Jung
              </p>
              <p className="mt-1 text-sm leading-6 text-foreground/90">
                {tema.jung}
              </p>
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Para experimentar
            </p>
            <ul className="mt-1 space-y-1.5">
              {tema.passos.map((passo) => (
                <li
                  key={passo}
                  className="flex gap-2 text-sm leading-6 text-foreground/90"
                >
                  <span aria-hidden="true" className="text-primary">
                    →
                  </span>
                  {passo}
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="text-sm leading-6 text-foreground/90">
          <span aria-hidden="true" className="text-primary">
            →{' '}
          </span>
          {tema.passos[0]}
        </p>
      )}
    </article>
  );
}

function Resultado({ resultado }: { resultado: ResultadoDoCruzamento }) {
  return (
    <div className="space-y-4" data-cruzamento="pronto">
      <p className="text-sm leading-6 text-foreground/90">{resultado.resumo}</p>
      {resultado.conflitos.length ? (
        <section className="space-y-3" aria-label="Onde a convivência atrita">
          <h3 className="text-sm font-semibold text-foreground">
            Onde a convivência pode atritar e como resolver
          </h3>
          <p className="text-sm leading-6 text-muted-foreground">
            {resultado.olharDoVinculo}
          </p>
          {resultado.conflitos.map((tema) => (
            <Tema key={tema.id} tema={tema} natureza="atrito" />
          ))}
        </section>
      ) : null}
      {resultado.forcas.length ? (
        <section className="space-y-3" aria-label="O que une vocês">
          <h3 className="text-sm font-semibold text-foreground">
            O que une vocês
          </h3>
          {resultado.forcas.map((tema) => (
            <Tema key={tema.id} tema={tema} natureza="apoio" />
          ))}
        </section>
      ) : null}
      <ul className="space-y-1">
        {resultado.avisos.map((aviso) => (
          <li key={aviso} className="text-xs leading-5 text-muted-foreground">
            {aviso}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Dados do parente e cruzamento dos mapas (tarefa 257). Todos os campos são
 * opcionais; com a data de nascimento o app cruza os dois mapas no servidor e
 * mostra só o resultado, com o olhar de Freud e de Jung. O mapa do parente
 * nunca aparece.
 */
export function CruzamentoComParente({ vinculo }: { vinculo: IdDoVinculo }) {
  const id = useId();
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [situacao, setSituacao] = useState<SituacaoDoCruzamento | null>(null);
  const [temDados, setTemDados] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    void buscarJson(rota(vinculo), { cache: 'no-store' }).then((resposta) => {
      if (!ativo) return;
      setCarregando(false);
      if (!resposta.ok) {
        setErro(resposta.falha.message);
        return;
      }
      const corpo = resposta.corpo as Resposta;
      setForm(doServidor(corpo.dados));
      setTemDados(corpo.dados !== null);
      setSituacao(corpo.cruzamento);
    });
    return () => {
      ativo = false;
    };
  }, [vinculo]);

  async function enviar(metodo: 'PUT' | 'DELETE') {
    setSalvando(true);
    setErro(null);
    setAviso(null);
    const resposta = await buscarJson(rota(vinculo), {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body:
        metodo === 'PUT'
          ? JSON.stringify({
              nome: form.nome.trim() || null,
              data: form.data || null,
              hora: form.hora || null,
              cidadeId: form.cidade?.id ?? null,
            })
          : undefined,
    });
    setSalvando(false);
    if (!resposta.ok) {
      setErro(resposta.falha.message);
      return;
    }
    const corpo = resposta.corpo as Resposta;
    setForm(doServidor(corpo.dados));
    setTemDados(corpo.dados !== null);
    setSituacao(corpo.cruzamento);
    setAviso(
      metodo === 'DELETE' || !corpo.dados ? 'Dados apagados.' : 'Dados salvos.'
    );
  }

  if (carregando) {
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Carregando…
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <form
        className="space-y-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          void enviar('PUT');
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`${id}-nome`}>Nome completo</Label>
            <Input
              id={`${id}-nome`}
              value={form.nome}
              maxLength={120}
              autoComplete="off"
              placeholder="Como esta pessoa se chama"
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-data`}>Data de nascimento</Label>
            <Input
              id={`${id}-data`}
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={form.data}
              onChange={(e) => setForm({ ...form, data: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-hora`}>Hora de nascimento</Label>
            <Input
              id={`${id}-hora`}
              type="time"
              value={form.hora}
              onChange={(e) => setForm({ ...form, hora: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`${id}-cidade`}>Cidade de nascimento</Label>
            <SeletorDeCidade
              id={`${id}-cidade`}
              valor={form.cidade}
              permitirLimpar
              aoEscolher={(cidade) => setForm({ ...form, cidade })}
            />
          </div>
        </div>
        <p className="rounded-xl bg-primary/8 p-3 text-sm leading-6 text-foreground/90">
          Os dados do seu parente ajudam a identificar melhor os conflitos entre
          vocês e a encontrar caminhos para resolvê-los. Nenhum campo é
          obrigatório: quanto mais você preencher, mais completa fica a leitura.
        </p>
        <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <LockKeyhole
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          Ficam guardados com criptografia e só você vê. O mapa do seu parente é
          usado apenas para o cruzamento e não aparece na tela.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={salvando}>
            {salvando ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            Salvar e cruzar os mapas
          </Button>
          {temDados ? (
            <Button
              type="button"
              variant="outline"
              disabled={salvando}
              onClick={() => void enviar('DELETE')}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Apagar dados
            </Button>
          ) : null}
          <span role="status" className="text-sm text-muted-foreground">
            {aviso}
          </span>
        </div>
        {erro ? (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        ) : null}
      </form>

      {situacao?.estado === 'pronto' ? (
        <Resultado resultado={situacao.resultado} />
      ) : situacao?.estado === 'falta-mapa-do-titular' ? (
        <p className="text-sm leading-6 text-muted-foreground">
          Para cruzar os mapas, informe a sua data e a sua cidade de nascimento
          no perfil.
        </p>
      ) : (
        <p className="text-sm leading-6 text-muted-foreground">
          Informe ao menos a data de nascimento para ver o cruzamento.
        </p>
      )}
    </div>
  );
}
