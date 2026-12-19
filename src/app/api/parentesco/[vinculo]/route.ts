import { NextResponse } from 'next/server';
import { z } from 'zod';

import { HttpError } from '@/lib/http-error';
import { lerJson, respostaDeErro } from '@/lib/http/api';
import {
  type IdDoVinculo,
  NOMES_DOS_VINCULOS,
} from '@/lib/lyra/vinculos-familiares';
import { requireServerSession } from '@/lib/mysql/server-auth';
import {
  apagarDadosDoParente,
  dadosDoParenteSchema,
  type DadosDoParenteNaTela,
  lerDadosDoParente,
  salvarDadosDoParente,
} from '@/lib/parentesco/dados-do-parente';
import { cruzamentoDoTitular } from '@/lib/parentesco/leitura-do-parente';
import { requireFeatureEnabled } from '@/lib/plans/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const SEM_CACHE = { 'Cache-Control': 'private, no-store' };

const vinculoSchema = z.enum(
  Object.keys(NOMES_DOS_VINCULOS) as [IdDoVinculo, ...IdDoVinculo[]]
);

type Contexto = { params: Promise<{ vinculo: string }> };

/**
 * Dados do parente e cruzamento dos mapas (tarefa 257). Só o próprio
 * titular, pela sessão: a rota não recebe id de usuário, então ninguém lê o
 * parente de outra conta. A resposta traz o resultado do cruzamento, nunca o
 * mapa do parente.
 */
async function abrir(c: Contexto) {
  const sessao = await requireServerSession();
  await requireFeatureEnabled(sessao, 'vedic_insights');
  const lido = vinculoSchema.safeParse((await c.params).vinculo);
  if (!lido.success) throw new HttpError('Vínculo desconhecido.', 404);
  return { userId: sessao.user.id, vinculo: lido.data };
}

async function resposta(
  userId: string,
  vinculo: IdDoVinculo,
  dados: DadosDoParenteNaTela | null
) {
  return NextResponse.json(
    { dados, cruzamento: await cruzamentoDoTitular(userId, vinculo, dados) },
    { headers: SEM_CACHE }
  );
}

export async function GET(_request: Request, c: Contexto) {
  try {
    const { userId, vinculo } = await abrir(c);
    return await resposta(
      userId,
      vinculo,
      await lerDadosDoParente(userId, vinculo)
    );
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível ler os dados do parente.');
  }
}

/** Grava os dados (todos opcionais); tudo vazio apaga o registro. */
export async function PUT(request: Request, c: Contexto) {
  try {
    const { userId, vinculo } = await abrir(c);
    const dados = await lerJson(request, dadosDoParenteSchema);
    let salvos: DadosDoParenteNaTela | null;
    try {
      salvos = await salvarDadosDoParente(userId, vinculo, dados);
    } catch (erro) {
      if (erro instanceof RangeError) throw new HttpError(erro.message, 400);
      throw erro;
    }
    return await resposta(userId, vinculo, salvos);
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível salvar os dados do parente.');
  }
}

export async function DELETE(_request: Request, c: Contexto) {
  try {
    const { userId, vinculo } = await abrir(c);
    await apagarDadosDoParente(userId, vinculo);
    return await resposta(userId, vinculo, null);
  } catch (erro) {
    return respostaDeErro(erro, 'Não foi possível apagar os dados do parente.');
  }
}
