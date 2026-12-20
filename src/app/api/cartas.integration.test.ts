import { describe, expect, it } from 'vitest';

import type { CartasDaPessoa } from '@/lib/cartas/servico';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { executeStatement, queryRows } from '@/lib/mysql/pool';

import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import * as cartas from './cartas/route';
import * as umaCarta from './cartas/[carta]/route';

async function comMapa(nome: string) {
  const pessoa = await criarUsuario('patient', nome);
  await executeStatement(
    `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
     birth_location='São Paulo', birth_latitude=-23.5505,
     birth_longitude=-46.6333, birth_timezone='America/Sao_Paulo' WHERE id=?`,
    [pessoa.id]
  );
  return pessoa;
}
const ler = async (usuario: UsuarioDeTeste) =>
  (await chamar(cartas.GET, { usuario })).json as CartasDaPessoa;
const guardar = (usuario: UsuarioDeTeste | null) =>
  chamar(cartas.POST, { method: 'POST', usuario });
const retirar = (usuario: UsuarioDeTeste | null, carta: string) =>
  chamar(umaCarta.DELETE, { method: 'DELETE', usuario, params: { carta } });

describe('carta do dia e coleção (tarefa 261)', () => {
  it('exige sessão e mapa pessoal', async () => {
    expect((await chamar(cartas.GET, { usuario: null })).status).toBe(401);
    expect((await guardar(null)).status).toBe(401);
    expect((await retirar(null, 'ponte')).status).toBe(401);
    const semMapa = await criarUsuario('patient', 'CartaSemMapa');
    expect(await ler(semMapa)).toEqual({ hoje: null, colecao: [] });
    expect((await guardar(semMapa)).status).toBe(409);
  });

  it('guarda a carta de hoje uma vez só, exporta e retira', async () => {
    const pessoa = await comMapa('CartaGuarda');
    const { hoje } = await ler(pessoa);
    expect(hoje).not.toBeNull();
    const respostas = await Promise.all([guardar(pessoa), guardar(pessoa)]);
    for (const { status } of respostas) expect(status).toBe(200);
    expect((await ler(pessoa)).colecao).toEqual([hoje]);
    const exportado = await exportarDadosDoTitular(pessoa.id);
    expect(exportado.cartas_guardadas).toEqual([hoje]);
    const retirada = await retirar(pessoa, hoje!.id);
    expect(retirada.json).toEqual({ colecao: [] });
    expect((await retirar(pessoa, hoje!.id)).status).toBe(404);
    expect((await retirar(pessoa, 'nao-existe')).status).toBe(404);
  });

  it('uma conta não vê nem retira a carta de outra', async () => {
    const dona = await comMapa('CartaDona');
    const outra = await comMapa('CartaOutra');
    await guardar(dona);
    const [carta] = (await ler(dona)).colecao;
    expect((await ler(outra)).colecao).toEqual([]);
    expect((await retirar(outra, carta.id)).status).toBe(404);
    expect(
      await queryRows('SELECT carta FROM cartas_guardadas WHERE user_id=?', [
        dona.id,
      ])
    ).toEqual([{ carta: carta.id }]);
  });
});
