import { lerPerfilAstrologico } from '@/lib/astrology/perfil-astrologico';
import { cidadePorId } from '@/lib/geo/cidades';
import { HttpError } from '@/lib/http-error';

import type { ConteudoGuardado } from './guardadas';
import {
  type LocalDeNascimento,
  montarConexao,
  type NascimentoInformado,
} from './sinastria';

function localDaCidade(
  cidadeId: number | null | undefined,
  rotulo: string
): LocalDeNascimento | null {
  if (!cidadeId) return null;
  const cidade = cidadePorId(cidadeId);
  if (!cidade)
    throw new HttpError(
      `${rotulo}: a cidade escolhida não está na base local.`,
      422
    );
  return {
    rotulo: cidade.rotulo,
    latitude: cidade.latitude,
    longitude: cidade.longitude,
    fuso: cidade.fuso,
  };
}

/**
 * Leitura da Alma Gêmea, pelo Motor da Lyra. Os dados do titular vêm do
 * perfil, a menos que a pessoa os tenha ajustado só para esta comparação.
 */
export async function lerConexao(
  userId: string,
  { outra, titular: ajuste }: ConteudoGuardado
) {
  let titular: NascimentoInformado;
  if (ajuste) {
    titular = {
      rotulo: 'Você',
      data: ajuste.data,
      hora: ajuste.hora,
      local: localDaCidade(ajuste.cidadeId, 'Você'),
      ocorrencia: ajuste.ocorrencia,
    };
  } else {
    const { nascimento } = await lerPerfilAstrologico(userId);
    if (!nascimento.data)
      throw new HttpError(
        'Informe a sua data de nascimento no perfil ou ajuste os seus dados nesta leitura.',
        422
      );
    titular = {
      rotulo: 'Você',
      data: nascimento.data,
      hora: nascimento.hora,
      local: nascimento.local,
    };
  }
  const apelido = outra.apelido?.trim() || 'A outra pessoa';
  return montarConexao(titular, {
    rotulo: apelido,
    data: outra.data,
    hora: outra.hora,
    local: localDaCidade(outra.cidadeId, apelido),
    ocorrencia: outra.ocorrencia,
  });
}
