import { beforeAll, describe, expect, it } from 'vitest';
import { executeStatement } from '@/lib/mysql/pool';
import { GET } from './inovacoes/route';
import { chamar } from '../../../../tests/integration/http';
import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../../tests/integration/fixtures';

const ROTA = '/api/astrologia/inovacoes';
const LISBOA = 2267057;

describe('Meu céu avançado: cidade escolhida (tarefa 273)', () => {
  let titular: UsuarioDeTeste;
  beforeAll(async () => {
    titular = await criarUsuario();
    await executeStatement(
      `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
       birth_location='São Paulo', birth_latitude=-23.5505,
       birth_longitude=-46.6333, birth_timezone='America/Sao_Paulo' WHERE id=?`,
      [titular.id]
    );
  });

  it('recusa acesso anônimo', async () => {
    expect(
      (
        await chamar(GET, {
          usuario: null,
          path: `${ROTA}?tipo=eclipses`,
        })
      ).status
    ).toBe(401);
  });

  it('calcula para a cidade escolhida e, sem ela, para a do perfil', async () => {
    const consulta = (extra: string) =>
      chamar(GET, {
        usuario: titular,
        path: `${ROTA}?tipo=astrocartografia${extra}`,
      });
    const padrao = await consulta('');
    const lisboa = await consulta(`&cidade=${LISBOA}`);
    expect(padrao.status).toBe(200);
    expect(lisboa.status).toBe(200);
    expect(padrao.json).toMatchObject({
      dados: {
        comparacao: {
          localConsultado: { latitude: -23.5505, longitude: -46.6333 },
        },
      },
    });
    const corpo = lisboa.json as {
      local: string;
      dados: {
        comparacao: {
          localConsultado: { latitude: number; longitude: number };
        };
      };
    };
    expect(corpo.local).toContain('Portugal');
    expect(corpo.dados.comparacao.localConsultado.latitude).toBeCloseTo(
      38.72,
      1
    );
  });

  it('recusa cidade que não existe na base', async () => {
    for (const cidade of ['0', 'abc', '']) {
      const resposta = await chamar(GET, {
        usuario: titular,
        path: `${ROTA}?tipo=eclipses&cidade=${cidade}`,
      });
      expect(resposta.status).toBe(400);
    }
  });
});
