'use client';

import { useState } from 'react';
import { Check, RefreshCw, Sparkle, Star } from 'lucide-react';
import { AccountSubscriptionCard } from '@/components/subscription/AccountSubscriptionCard';
import { BillingActionPanel } from '@/components/subscription/BillingActionPanel';
import { SeuUsoDeIa } from './SeuUsoDeIa';
import { PlanBadge } from '@/components/subscription/PlanBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAccountResource } from '@/hooks/use-account-resource';
import { useAccountSubscription } from '@/hooks/use-account-subscription';
import { cn } from '@/lib/utils';
import type { PlanMatrixResponse } from '@/types/subscription';

import estilo from './PlansContent.module.css';

/** Constelação no canto do cartão do plano (anexo da tarefa 319). */
function ConstelacaoDoPlano() {
  const estrela = (x: number, y: number, r: number) =>
    `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      className={estilo.constelacao}
    >
      <g fill="none" className={estilo.aneis}>
        <circle cx="180" cy="70" r="60" />
        <circle cx="180" cy="70" r="88" />
        <circle cx="180" cy="70" r="116" />
        <path d="M180 70L110 140M110 70H240M180 0V150" />
      </g>
      <path
        d="M152 58L210 36L196 84L150 96Z"
        fill="none"
        className={estilo.linhas}
      />
      <g className={estilo.estrelas}>
        <path d={estrela(152, 58, 7)} />
        <path d={estrela(210, 36, 9)} />
        <path d={estrela(196, 84, 6)} />
        <path d={estrela(150, 96, 9)} />
        <path d={estrela(118, 40, 3)} />
        <path d={estrela(128, 128, 3)} />
        <path d={estrela(170, 150, 3.5)} />
      </g>
    </svg>
  );
}

function catalogoValido(payload: unknown): payload is PlanMatrixResponse {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'plans' in payload &&
    Array.isArray(payload.plans)
  );
}

export function PlansContent({
  compacto = false,
}: {
  /** Versão menor para o popup Planos do cabeçalho (tarefa 344). */
  compacto?: boolean;
} = {}) {
  const assinatura = useAccountSubscription();
  const catalogo = useAccountResource<PlanMatrixResponse>({
    endpoint: '/api/public/plans',
    isValid: catalogoValido,
    fallbackErrorMessage: 'Não foi possível consultar os planos.',
    errorToastTitle: 'Planos indisponíveis',
  });
  const [ciclo, setCiclo] = useState<'monthly' | 'annual'>('monthly');
  const planos = catalogo.data?.plans.filter(
    (p) => p.key !== 'admin' && p.isActive && p.isPublic
  );
  // Plano com valores de colaboração é só mensal (tarefa 226): o seletor de
  // ciclo só aparece se algum plano tiver preço anual próprio.
  const temCicloAnual = Boolean(
    planos?.some((p) => p.contributionOptions.length === 0 && p.annualPrice > 0)
  );
  const cicloEmUso = temCicloAnual ? ciclo : 'monthly';
  const planoEmUso = assinatura.data?.plan;
  return (
    <div className={cn(compacto && estilo.compacto)}>
      {/* Abertura do anexo da tarefa 319: título à esquerda e o plano atual
          num quadro à direita. */}
      <section className={estilo.abertura}>
        <div className="min-w-0">
          <p className={estilo.olho}>Seu próximo passo</p>
          <h2 className={estilo.titulo}>Seu espaço, seu plano</h2>
          <p className={estilo.descricao}>
            Compare os recursos e escolha como explorar a Lyra.
          </p>
        </div>
        {planoEmUso ? (
          <div className={estilo.planoAtual}>
            <p>
              Seu plano atual: <strong>{planoEmUso.name}</strong>
            </p>
            <span className={estilo.ativo}>
              <Star aria-hidden="true" />
              Plano ativo
            </span>
          </div>
        ) : null}
      </section>
      {catalogo.loading || assinatura.loading ? (
        <div
          role="status"
          aria-label="Carregando planos"
          className="grid gap-4"
        >
          {[0, 1].map((n) => (
            <Skeleton key={n} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : !planos || !assinatura.data ? (
        <Card>
          <CardHeader>
            <CardTitle>Não foi possível carregar os planos</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onClick={() => {
                void catalogo.refresh();
                void assinatura.refresh();
              }}
            >
              <RefreshCw aria-hidden="true" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className={compacto ? 'space-y-4' : 'space-y-6'}>
          {temCicloAnual ? (
            <div
              role="group"
              aria-label="Ciclo de pagamento"
              className="flex justify-end gap-2"
            >
              <Button
                variant={ciclo === 'monthly' ? 'default' : 'outline'}
                aria-pressed={ciclo === 'monthly'}
                onClick={() => setCiclo('monthly')}
              >
                Mensal
              </Button>
              <Button
                variant={ciclo === 'annual' ? 'default' : 'outline'}
                aria-pressed={ciclo === 'annual'}
                onClick={() => setCiclo('annual')}
              >
                Anual
              </Button>
            </div>
          ) : null}
          {planos.length === 0 ? (
            <p role="status">
              Nenhum plano está disponível para comparação agora.
            </p>
          ) : null}
          {planos.map((plano) => {
            const atual = plano.key === assinatura.data!.plan.key;
            const formatar = (valor: number) =>
              new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: plano.currencyCode,
              }).format(valor);
            const valores = plano.contributionOptions;
            const comValores = valores.length > 0;
            const precos = comValores
              ? valores.map((v) => formatar(v.monthlyPrice))
              : [
                  formatar(
                    cicloEmUso === 'annual'
                      ? plano.annualPrice
                      : plano.monthlyPrice
                  ),
                ];
            const recursos = plano.features.filter(
              (f) =>
                f.enabled && (f.featureType !== 'quota' || f.quotaValue !== 0)
            );
            const abaixoDoAtual =
              plano.key === 'free' ||
              plano.displayOrder < assinatura.data!.plan.displayOrder;
            return (
              <article
                key={plano.id}
                className={cn(estilo.plano, atual && estilo.planoEmUso)}
                aria-labelledby={`plano-${plano.id}`}
              >
                <div className={estilo.resumo}>
                  <PlanBadge planKey={plano.key} label={plano.name} />
                  <h3 id={`plano-${plano.id}`} className={estilo.nome}>
                    {plano.name}
                  </h3>
                  <p className={estilo.apoio}>{plano.tagline}</p>
                  {/* flex-wrap: com texto a 200%, o "/mês" desce de linha
                      em vez de passar da borda. */}
                  <p className={estilo.preco}>
                    {precos.map((valor, indice) => (
                      <span
                        key={valor}
                        className="inline-flex items-baseline gap-x-1.5"
                      >
                        {indice > 0 ? (
                          <span className={estilo.ou}>ou</span>
                        ) : null}
                        <span>{valor}</span>
                      </span>
                    ))}
                    <span className={estilo.periodo}>
                      /{cicloEmUso === 'annual' ? 'ano' : 'mês'}
                    </span>
                  </p>
                  {comValores ? (
                    <>
                      <p className={estilo.miudo}>
                        Assinatura mensal recorrente, cobrada automaticamente
                        todo mês.
                      </p>
                      {/* Os valores dão o mesmo acesso e a pessoa escolhe
                          com quanto colabora. */}
                      <div className={estilo.destaque}>
                        {plano.highlightText ? (
                          <p className={estilo.destaqueTitulo}>
                            {plano.highlightText}
                          </p>
                        ) : null}
                        <p>{plano.description}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className={estilo.apoio}>{plano.description}</p>
                      {plano.highlightText ? (
                        <p className={estilo.destaqueTitulo}>
                          {plano.highlightText}
                        </p>
                      ) : null}
                    </>
                  )}
                  {abaixoDoAtual ? (
                    <>
                      {atual ? null : (
                        <p className={estilo.emUso}>
                          Seu plano atual ({assinatura.data!.plan.name})
                        </p>
                      )}
                      <p className={estilo.miudo}>
                        {atual
                          ? 'Você já está neste plano.'
                          : 'Seu plano atual já oferece um nível superior. Para alterar ou encerrar a assinatura, use Sua assinatura, nesta página.'}
                      </p>
                    </>
                  ) : (
                    <BillingActionPanel
                      currentPlanKey={assinatura.data!.plan.key}
                      preferredPlanKey={plano.key}
                      billingInterval={cicloEmUso}
                      compact
                    />
                  )}
                </div>
                <div className={estilo.recursos}>
                  <ConstelacaoDoPlano />
                  <h4 className={estilo.recursosTitulo}>
                    <Sparkle aria-hidden="true" />
                    Recursos incluídos no plano
                  </h4>
                  <ul
                    className={estilo.lista}
                    aria-label={`Recursos do plano ${plano.name}`}
                  >
                    {recursos.map((f) => (
                      <li key={f.key}>
                        <Check aria-hidden="true" />
                        <span>
                          {f.name}
                          {f.featureType === 'quota' && f.quotaValue !== null
                            ? `: ${new Intl.NumberFormat('pt-BR').format(f.quotaValue)} ${f.unit ?? ''}`
                            : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
          <p className={estilo.aviso}>
            Seu plano só muda após a confirmação do pagamento. Você poderá
            revisar as condições antes de concluir.
          </p>
        </div>
      )}
      {/* A assinatura (ciclo, status, consumo e ações) fica só aqui em
          Planos (tarefa 351); o pop-up compacto não repete o quadro. */}
      {compacto ? null : (
        <section
          id="sua-assinatura"
          aria-label="Sua assinatura"
          className="mt-8 scroll-mt-24"
        >
          <AccountSubscriptionCard />
        </section>
      )}
      <SeuUsoDeIa />
    </div>
  );
}
