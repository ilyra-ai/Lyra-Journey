import { randomUUID } from 'node:crypto';
import type { PoolConnection } from 'mysql2/promise';
import { z } from 'zod';

import type { RegistroDeUso } from '@/lib/ai/uso';
import { gravarUsoNoBanco, intervaloDoMes } from '@/lib/ai/uso-servico';
import { HttpError } from '@/lib/http-error';
import { executeStatement, queryRows, withTransaction } from '@/lib/mysql/pool';
import type { AmbienteDePagamento } from '@/lib/pagamentos/credenciais';

import { TOKENS_ESGOTADOS } from './mensagens';

/**
 * Tokens da Lyra (tarefa 389).
 *
 * Cada resposta de modelo de IA já é registrada em `ia_uso` (tarefa 163). A
 * conta de tokens de uma resposta é entrada + saída. O plano dá um limite por
 * mês do calendário (UTC, o mesmo do painel "Seu uso de IA"); acabado o
 * limite, o motor da Lyra passa a usar os tokens comprados em pacotes, que
 * não vencem. Respostas com a chave da própria pessoa (rótulo `*-byok`) e
 * tentativas que falharam não contam.
 */

/** Rótulos que usam a chave da própria pessoa: não são o motor da Lyra. */
const FORA_DO_MOTOR = '%-byok';

export function tokensDaResposta(uso: {
  entrada: number | null;
  saida: number | null;
}) {
  return Math.max(0, (uso.entrada ?? 0) + (uso.saida ?? 0));
}

export function mesAtual(agora = new Date()) {
  return agora.toISOString().slice(0, 7);
}

function inteiro(valor: unknown) {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
}

/** Limite mensal do plano em vigor; `null` quando o plano não tem limite. */
export async function limiteDoPlano(userId: string, db?: PoolConnection) {
  const [linha] = await queryRows<{ tokens_mensais: number | string | null }>(
    `SELECT p.tokens_mensais
       FROM user_subscriptions us
       JOIN subscription_plans p ON p.id = us.plan_id
      WHERE us.user_id = ? AND us.status = 'active'
        AND (us.ended_at IS NULL OR us.ended_at > UTC_TIMESTAMP())
      ORDER BY us.current_period_end DESC, us.created_at DESC
      LIMIT 1`,
    [userId],
    db
  );
  if (!linha || linha.tokens_mensais === null) return null;
  return inteiro(linha.tokens_mensais);
}

/**
 * Tokens do motor da Lyra usados no mês. Com `ateId`, só as respostas
 * registradas até aquela linha: assim duas respostas simultâneas não contam
 * o mesmo excedente duas vezes.
 */
export async function tokensUsadosNoMes(
  userId: string,
  mes: string,
  db?: PoolConnection,
  ateId?: number
) {
  const [inicio, fim] = intervaloDoMes(mes);
  const [linha] = await queryRows<{ total: string | null }>(
    `SELECT CAST(SUM(COALESCE(tokens_entrada, 0) + COALESCE(tokens_saida, 0)) AS CHAR) AS total
       FROM ia_uso
      WHERE user_id = ? AND created_at >= ? AND created_at < ?
        AND resultado <> 'falhou' AND rotulo NOT LIKE ?
        ${ateId === undefined ? '' : 'AND id <= ?'}`,
    ateId === undefined
      ? [userId, inicio, fim, FORA_DO_MOTOR]
      : [userId, inicio, fim, FORA_DO_MOTOR, ateId],
    db
  );
  return inteiro(linha?.total);
}

export async function saldoComprado(userId: string, db?: PoolConnection) {
  const [linha] = await queryRows<{ saldo: number | string }>(
    'SELECT saldo FROM tokens_saldos WHERE user_id = ?',
    [userId],
    db
  );
  return inteiro(linha?.saldo);
}

export interface SituacaoDosTokens {
  mes: string;
  /** Administradores não têm limite. */
  ilimitado: boolean;
  limiteDoPlano: number | null;
  usadosNoMes: number;
  /** O que ainda resta do limite do plano neste mês. */
  restanteDoPlano: number | null;
  saldoComprado: number;
  disponivel: boolean;
}

export async function situacaoDosTokens(
  userId: string,
  role: string
): Promise<SituacaoDosTokens> {
  const mes = mesAtual();
  const [limite, usados, saldo] = await Promise.all([
    role === 'admin' ? Promise.resolve(null) : limiteDoPlano(userId),
    tokensUsadosNoMes(userId, mes),
    saldoComprado(userId),
  ]);
  const ilimitado = role === 'admin';
  const restante = limite === null ? null : Math.max(0, limite - usados);
  return {
    mes,
    ilimitado,
    limiteDoPlano: limite,
    usadosNoMes: usados,
    restanteDoPlano: restante,
    saldoComprado: saldo,
    disponivel: ilimitado || restante === null || restante > 0 || saldo > 0,
  };
}

/** Barra a chamada ao motor da Lyra quando o plano e o saldo acabaram. */
export async function exigirTokensDisponiveis(session: {
  user: { id: string; role: string };
}) {
  if (session.user.role === 'admin') return;
  const situacao = await situacaoDosTokens(session.user.id, session.user.role);
  if (situacao.disponivel) return;
  throw new HttpError(TOKENS_ESGOTADOS, 402);
}

/**
 * Depois de registrar uma resposta em `ia_uso`, debita do saldo comprado a
 * parte que passou do limite do plano. Sem limite, nada a debitar.
 */
export async function debitarExcedente(options: {
  userId: string;
  usoId: number;
  tokens: number;
  rotulo: string;
}) {
  if (options.tokens <= 0 || options.rotulo.endsWith('-byok')) return 0;
  return withTransaction(async (db) => {
    const limite = await limiteDoPlano(options.userId, db);
    if (limite === null) return 0;
    const usados = await tokensUsadosNoMes(
      options.userId,
      mesAtual(),
      db,
      options.usoId
    );
    const antes = Math.max(0, usados - options.tokens - limite);
    const depois = Math.max(0, usados - limite);
    const excedente = depois - antes;
    if (excedente <= 0) return 0;
    const [linha] = await queryRows<{ saldo: number | string }>(
      'SELECT saldo FROM tokens_saldos WHERE user_id = ? FOR UPDATE',
      [options.userId],
      db
    );
    const debito = Math.min(inteiro(linha?.saldo), excedente);
    if (debito <= 0) return 0;
    await executeStatement(
      'UPDATE tokens_saldos SET saldo = saldo - ? WHERE user_id = ?',
      [debito, options.userId],
      db
    );
    await executeStatement(
      `INSERT INTO tokens_movimentos (user_id, tipo, origem, tokens, motivo)
       VALUES (?, 'consumo', 'tokens', ?, ?)`,
      [options.userId, -debito, options.rotulo.slice(0, 200)],
      db
    );
    return debito;
  });
}

/**
 * Registro do uso ligado na inicialização do servidor: grava a resposta e
 * debita do saldo comprado o que passou do limite do plano.
 */
export async function gravarUsoEDebitarTokens(r: RegistroDeUso) {
  const usoId = await gravarUsoNoBanco(r);
  if (!r.titular || r.resultado === 'falhou') return;
  await debitarExcedente({
    userId: r.titular,
    usoId,
    tokens: tokensDaResposta(r.uso),
    rotulo: r.rotulo,
  });
}

// ---------------------------------------------------------------- pacotes

export interface PacoteDeTokens {
  id: string;
  nome: string;
  tokens: number;
  precoCentavos: number;
  moeda: string;
  ativo: boolean;
  ordem: number;
}

export const esquemaDoPacote = z
  .object({
    nome: z.string().trim().min(2).max(80),
    tokens: z.number().int().min(1000).max(1_000_000_000),
    precoCentavos: z.number().int().min(100).max(100_000_000),
    moeda: z
      .string()
      .regex(/^[A-Z]{3}$/, 'Moeda com 3 letras (ex.: BRL).')
      .default('BRL'),
    ativo: z.boolean().default(true),
    ordem: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

function paraPacote(l: {
  id: string;
  nome: string;
  tokens: number | string;
  preco_centavos: number | string;
  moeda: string;
  ativo: number | boolean;
  ordem: number | string;
}): PacoteDeTokens {
  return {
    id: l.id,
    nome: l.nome,
    tokens: inteiro(l.tokens),
    precoCentavos: inteiro(l.preco_centavos),
    moeda: l.moeda,
    ativo: Boolean(l.ativo),
    ordem: inteiro(l.ordem),
  };
}

export async function listarPacotes(somenteAtivos: boolean) {
  const linhas = await queryRows<Parameters<typeof paraPacote>[0]>(
    `SELECT id, nome, tokens, preco_centavos, moeda, ativo, ordem
       FROM tokens_pacotes ${somenteAtivos ? 'WHERE ativo = TRUE' : ''}
      ORDER BY ordem, tokens`
  );
  return linhas.map(paraPacote);
}

export async function salvarPacote(
  dados: z.infer<typeof esquemaDoPacote>,
  id?: string
) {
  if (id) {
    const r = await executeStatement(
      `UPDATE tokens_pacotes
          SET nome = ?, tokens = ?, preco_centavos = ?, moeda = ?, ativo = ?, ordem = ?
        WHERE id = ?`,
      [
        dados.nome,
        dados.tokens,
        dados.precoCentavos,
        dados.moeda,
        dados.ativo,
        dados.ordem,
        id,
      ]
    );
    if (r.affectedRows === 0)
      throw new HttpError('Pacote de tokens não encontrado.', 404);
    return id;
  }
  const novo = randomUUID();
  await executeStatement(
    `INSERT INTO tokens_pacotes (id, nome, tokens, preco_centavos, moeda, ativo, ordem)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      novo,
      dados.nome,
      dados.tokens,
      dados.precoCentavos,
      dados.moeda,
      dados.ativo,
      dados.ordem,
    ]
  );
  return novo;
}

/** As compras guardam nome, tokens e valor: apagar o pacote não as altera. */
export async function apagarPacote(id: string) {
  const r = await executeStatement('DELETE FROM tokens_pacotes WHERE id = ?', [
    id,
  ]);
  if (r.affectedRows === 0)
    throw new HttpError('Pacote de tokens não encontrado.', 404);
}

// ---------------------------------------------------------------- compras

export async function criarPedidoDeCompra(options: {
  userId: string;
  pacoteId: string;
  ambiente: AmbienteDePagamento;
}) {
  const [pacote] = (await listarPacotes(true)).filter(
    (p) => p.id === options.pacoteId
  );
  if (!pacote)
    throw new HttpError('Este pacote de tokens não está disponível.', 404);
  const id = randomUUID();
  await executeStatement(
    `INSERT INTO tokens_compras
       (id, user_id, origem, pacote_id, pacote_nome, tokens, valor_centavos, moeda, ambiente)
     VALUES (?, ?, 'tokens', ?, ?, ?, ?, ?, ?)`,
    [
      id,
      options.userId,
      pacote.id,
      pacote.nome,
      pacote.tokens,
      pacote.precoCentavos,
      pacote.moeda,
      options.ambiente,
    ]
  );
  return { compraId: id, pacote };
}

export async function ligarSessaoDeCheckout(
  compraId: string,
  checkoutSessionId: string
) {
  await executeStatement(
    `UPDATE tokens_compras SET checkout_session_id = ?
      WHERE id = ? AND status = 'pendente'`,
    [checkoutSessionId, compraId]
  );
}

/**
 * Credita uma compra paga, uma vez só: o webhook pode chegar repetido ou fora
 * de ordem. Confere conta, valor e moeda contra o pedido gravado.
 */
export async function creditarCompra(options: {
  compraId: string;
  userId: string;
  checkoutSessionId: string;
  valorCentavos: number | null;
  moeda: string | null;
  faturaExterna: string | null;
}) {
  return withTransaction(async (db) => {
    const [compra] = await queryRows<{
      user_id: string;
      tokens: number | string;
      valor_centavos: number | string;
      moeda: string;
      status: string;
    }>(
      `SELECT user_id, tokens, valor_centavos, moeda, status
         FROM tokens_compras WHERE id = ? FOR UPDATE`,
      [options.compraId],
      db
    );
    if (!compra)
      throw new HttpError(
        `Compra de tokens ${options.compraId} não encontrada.`,
        404
      );
    if (compra.status === 'paga') return { creditada: false, duplicada: true };
    if (compra.user_id !== options.userId)
      throw new HttpError('A compra de tokens não pertence a esta conta.', 400);
    if (
      options.valorCentavos !== inteiro(compra.valor_centavos) ||
      (options.moeda ?? '').toUpperCase() !== compra.moeda
    )
      throw new HttpError(
        'O valor pago não confere com o pacote de tokens pedido.',
        400
      );
    const tokens = inteiro(compra.tokens);
    await executeStatement(
      `UPDATE tokens_compras
          SET status = 'paga', paga_em = UTC_TIMESTAMP(3),
              checkout_session_id = ?, fatura_externa = ?
        WHERE id = ?`,
      [options.checkoutSessionId, options.faturaExterna, options.compraId],
      db
    );
    await executeStatement(
      `INSERT INTO tokens_saldos (user_id, saldo) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE saldo = saldo + VALUES(saldo)`,
      [options.userId, tokens],
      db
    );
    await executeStatement(
      `INSERT INTO tokens_movimentos (user_id, tipo, origem, tokens, compra_id)
       VALUES (?, 'compra', 'tokens', ?, ?)`,
      [options.userId, tokens, options.compraId],
      db
    );
    return { creditada: true, duplicada: false };
  });
}

export async function expirarCompra(compraId: string) {
  await executeStatement(
    `UPDATE tokens_compras SET status = 'expirada'
      WHERE id = ? AND status = 'pendente'`,
    [compraId]
  );
}

// ---------------------------------------------------------- administração

export const esquemaDoLimite = z
  .object({
    planoId: z.uuid(),
    tokensMensais: z.number().int().min(0).max(1_000_000_000_000).nullable(),
  })
  .strict();

export async function definirLimiteDoPlano(
  dados: z.infer<typeof esquemaDoLimite>
) {
  const r = await executeStatement(
    'UPDATE subscription_plans SET tokens_mensais = ? WHERE id = ?',
    [dados.tokensMensais, dados.planoId]
  );
  if (r.affectedRows === 0) throw new HttpError('Plano não encontrado.', 404);
}

export const esquemaDoAjuste = z
  .object({
    email: z.email().max(255),
    tokens: z
      .number()
      .int()
      .min(-1_000_000_000)
      .max(1_000_000_000)
      .refine((n) => n !== 0, 'Informe quantos tokens creditar ou debitar.'),
    motivo: z.string().trim().min(3).max(200),
  })
  .strict();

/** Crédito ou débito manual do saldo comprado, com motivo e autor no extrato. */
export async function ajustarSaldo(
  dados: z.infer<typeof esquemaDoAjuste>,
  autorId: string
) {
  return withTransaction(async (db) => {
    const [conta] = await queryRows<{ id: string }>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [dados.email.trim().toLowerCase()],
      db
    );
    if (!conta) throw new HttpError('Conta não encontrada.', 404);
    await executeStatement(
      'INSERT IGNORE INTO tokens_saldos (user_id, saldo) VALUES (?, 0)',
      [conta.id],
      db
    );
    const [linha] = await queryRows<{ saldo: number | string }>(
      'SELECT saldo FROM tokens_saldos WHERE user_id = ? FOR UPDATE',
      [conta.id],
      db
    );
    const novo = inteiro(linha?.saldo) + dados.tokens;
    if (novo < 0)
      throw new HttpError(
        `O débito passa do saldo comprado (${inteiro(linha?.saldo)} tokens).`,
        400
      );
    await executeStatement(
      'UPDATE tokens_saldos SET saldo = ? WHERE user_id = ?',
      [novo, conta.id],
      db
    );
    await executeStatement(
      `INSERT INTO tokens_movimentos (user_id, tipo, origem, tokens, motivo, autor_id)
       VALUES (?, 'ajuste', 'administracao', ?, ?, ?)`,
      [conta.id, dados.tokens, dados.motivo, autorId],
      db
    );
    return { userId: conta.id, saldo: novo };
  });
}

export interface PlanoComLimite {
  id: string;
  chave: string;
  nome: string;
  ativo: boolean;
  tokensMensais: number | null;
}

/** Compra listada para a administração, com a origem: plano ou tokens. */
export interface CompraListada {
  origem: 'plano' | 'tokens';
  referencia: string;
  descricao: string;
  conta: string | null;
  tokens: number | null;
  valorCentavos: number | null;
  moeda: string | null;
  ambiente: string;
  status: string;
  data: string | null;
}

export interface SaldoListado {
  email: string;
  saldo: number;
  atualizadoEm: string;
}

export interface PainelDeTokens {
  mes: string;
  planos: PlanoComLimite[];
  pacotes: PacoteDeTokens[];
  saldos: SaldoListado[];
  compras: CompraListada[];
}

function texto(valor: Date | string | null) {
  if (valor === null) return null;
  return valor instanceof Date
    ? valor.toISOString()
    : new Date(`${String(valor).replace(' ', 'T')}Z`).toISOString();
}

export async function carregarPainelDeTokens(): Promise<PainelDeTokens> {
  const [planos, pacotes, saldos, compras] = await Promise.all([
    queryRows<{
      id: string;
      plan_key: string;
      name: string;
      is_active: number;
      tokens_mensais: number | string | null;
    }>(
      `SELECT id, plan_key, name, is_active, tokens_mensais
         FROM subscription_plans
        -- Administradores usam a Lyra sem limite: o plano deles não entra.
        WHERE plan_key <> 'admin'
        ORDER BY display_order, name`
    ),
    listarPacotes(false),
    queryRows<{ email: string; saldo: number | string; updated_at: Date }>(
      `SELECT u.email, s.saldo, s.updated_at
         FROM tokens_saldos s JOIN users u ON u.id = s.user_id
        WHERE s.saldo > 0
        ORDER BY s.saldo DESC LIMIT 50`
    ),
    queryRows<{
      origem: 'plano' | 'tokens';
      referencia: string;
      descricao: string;
      conta: string | null;
      tokens: number | string | null;
      valor: number | string | null;
      moeda: string | null;
      ambiente: string;
      status: string;
      data: Date | string | null;
    }>(
      `(SELECT 'tokens' AS origem, c.id AS referencia, c.pacote_nome AS descricao,
               u.email AS conta, c.tokens, c.valor_centavos AS valor, c.moeda,
               c.ambiente, c.status, COALESCE(c.paga_em, c.created_at) AS data
          FROM tokens_compras c JOIN users u ON u.id = c.user_id
         WHERE c.status = 'paga')
       UNION ALL
       (SELECT 'plano', i.external_invoice_id, COALESCE(i.invoice_number, 'Assinatura de plano'),
               NULL, NULL, i.amount_paid, i.currency_code, i.environment, i.status,
               COALESCE(i.paid_at, i.provider_created_at)
          FROM billing_invoice_records i
         WHERE i.status = 'paid' AND i.external_subscription_id IS NOT NULL)
       ORDER BY data DESC LIMIT 50`
    ),
  ]);
  return {
    mes: mesAtual(),
    planos: planos.map((p) => ({
      id: p.id,
      chave: p.plan_key,
      nome: p.name,
      ativo: Boolean(p.is_active),
      tokensMensais:
        p.tokens_mensais === null ? null : inteiro(p.tokens_mensais),
    })),
    pacotes,
    saldos: saldos.map((s) => ({
      email: s.email,
      saldo: inteiro(s.saldo),
      atualizadoEm: texto(s.updated_at) ?? '',
    })),
    compras: compras.map((c) => ({
      origem: c.origem,
      referencia: c.referencia,
      descricao: c.descricao,
      conta: c.conta,
      tokens: c.tokens === null ? null : inteiro(c.tokens),
      valorCentavos: c.valor === null ? null : inteiro(c.valor),
      moeda: c.moeda,
      ambiente: c.ambiente,
      status: c.status,
      data: texto(c.data),
    })),
  };
}

export interface IndicadoresDeTokens {
  mes: string;
  /** Tokens do motor da Lyra usados por todas as contas no mês. */
  consumidos: number;
  contasQueUsaram: number;
  /** Contas que passaram do limite do plano no mês. */
  contasAcimaDoLimite: number;
  vendidos: number;
  comprasPagas: number;
  /** Receita das compras de tokens no mês, por moeda, em centavos. */
  receita: { moeda: string; centavos: number }[];
  /** Tokens comprados ainda não usados (todas as contas). */
  saldoEmAberto: number;
  /** Compras pagas no mês por origem: plano (faturas) e tokens. */
  comprasPorOrigem: { plano: number; tokens: number };
}

export async function indicadoresDeTokens(
  mes: string
): Promise<IndicadoresDeTokens> {
  const [inicio, fim] = intervaloDoMes(mes);
  const [uso, porConta, vendas, receita, saldo, planos] = await Promise.all([
    queryRows<{ total: string | null; contas: number }>(
      `SELECT CAST(SUM(COALESCE(tokens_entrada, 0) + COALESCE(tokens_saida, 0)) AS CHAR) AS total,
              COUNT(DISTINCT user_id) AS contas
         FROM ia_uso
        WHERE created_at >= ? AND created_at < ? AND user_id IS NOT NULL
          AND resultado <> 'falhou' AND rotulo NOT LIKE ?`,
      [inicio, fim, FORA_DO_MOTOR]
    ),
    queryRows<{ acima: number }>(
      `SELECT COUNT(*) AS acima FROM (
         SELECT u.user_id, SUM(COALESCE(u.tokens_entrada, 0) + COALESCE(u.tokens_saida, 0)) AS usados,
                MAX(p.tokens_mensais) AS limite
           FROM ia_uso u
           JOIN user_subscriptions us ON us.user_id = u.user_id AND us.status = 'active'
             AND (us.ended_at IS NULL OR us.ended_at > UTC_TIMESTAMP())
           JOIN subscription_plans p ON p.id = us.plan_id
          WHERE u.created_at >= ? AND u.created_at < ?
            AND u.resultado <> 'falhou' AND u.rotulo NOT LIKE ?
            AND p.tokens_mensais IS NOT NULL
          GROUP BY u.user_id
       ) t WHERE t.usados > t.limite`,
      [inicio, fim, FORA_DO_MOTOR]
    ),
    queryRows<{ tokens: string | null; compras: number }>(
      `SELECT CAST(SUM(tokens) AS CHAR) AS tokens, COUNT(*) AS compras
         FROM tokens_compras
        WHERE status = 'paga' AND paga_em >= ? AND paga_em < ?`,
      [inicio, fim]
    ),
    queryRows<{ moeda: string; centavos: string }>(
      `SELECT moeda, CAST(SUM(valor_centavos) AS CHAR) AS centavos
         FROM tokens_compras
        WHERE status = 'paga' AND paga_em >= ? AND paga_em < ?
        GROUP BY moeda ORDER BY moeda`,
      [inicio, fim]
    ),
    queryRows<{ total: string | null }>(
      'SELECT CAST(SUM(saldo) AS CHAR) AS total FROM tokens_saldos'
    ),
    queryRows<{ total: number }>(
      `SELECT COUNT(*) AS total FROM billing_invoice_records
        WHERE status = 'paid' AND external_subscription_id IS NOT NULL
          AND paid_at >= ? AND paid_at < ?`,
      [inicio, fim]
    ),
  ]);
  return {
    mes,
    consumidos: inteiro(uso[0]?.total),
    contasQueUsaram: inteiro(uso[0]?.contas),
    contasAcimaDoLimite: inteiro(porConta[0]?.acima),
    vendidos: inteiro(vendas[0]?.tokens),
    comprasPagas: inteiro(vendas[0]?.compras),
    receita: receita.map((r) => ({
      moeda: r.moeda,
      centavos: inteiro(r.centavos),
    })),
    saldoEmAberto: inteiro(saldo[0]?.total),
    comprasPorOrigem: {
      plano: inteiro(planos[0]?.total),
      tokens: inteiro(vendas[0]?.compras),
    },
  };
}
