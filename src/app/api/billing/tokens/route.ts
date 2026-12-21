import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { criarCheckoutDeTokens } from '@/lib/billing/service';
import { lerJson, respostaDeErro } from '@/lib/http/api';
import { requireServerSession } from '@/lib/mysql/server-auth';

export const runtime = 'nodejs';

const pedidoSchema = z.object({ pacoteId: z.uuid() }).strict();

/** Abre o checkout da Stripe para um pacote de tokens da Lyra (tarefa 389). */
export async function POST(request: NextRequest) {
  try {
    const session = await requireServerSession();
    const { pacoteId } = await lerJson(request, pedidoSchema);
    const url = await criarCheckoutDeTokens({
      session,
      pacoteId,
      origin: request.nextUrl.origin,
    });
    return NextResponse.json({ url });
  } catch (error) {
    return respostaDeErro(error, 'Falha ao abrir a compra de tokens da Lyra.');
  }
}
