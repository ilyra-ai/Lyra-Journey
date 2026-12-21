import { describe, expect, it } from 'vitest';

import { somarDias } from '@/lib/acontecimentos/analise';
import { dataLocal } from '@/lib/astrology/tempo';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { runUpdateQuery } from '@/lib/mysql/data-api';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import type { SequenciaDeDias } from '@/lib/presenca/sequencia';

import {
  criarUsuario,
  type UsuarioDeTeste,
} from '../../../../tests/integration/fixtures';
import { chamar } from '../../../../tests/integration/http';
import * as nivelDoPerfil from '../perfil/nivel-de-atividade/route';
import * as presenca from './painel/presenca/route';

// Kiritimati (UTC+14) e Niue (UTC-11) nunca estão no mesmo dia civil.
async function comFuso(nome: string, fuso: string) {
  const pessoa = await criarUsuario('patient', nome);
  await executeStatement(
    `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
     birth_location='Teste', birth_latitude=-10, birth_longitude=-150,
     birth_timezone=? WHERE id=?`,
    [fuso, pessoa.id]
  );
  return pessoa;
}
const abrir = (usuario: UsuarioDeTeste | null) =>
  chamar(presenca.POST, { method: 'POST', usuario });
const contar = async (id: string) =>
  (
    await queryRows<{ dia: string }>(
      "SELECT DATE_FORMAT(dia,'%Y-%m-%d') AS dia FROM dias_com_a_lyra WHERE user_id=? ORDER BY dia",
      [id]
    )
  ).map((linha) => linha.dia);

describe('dias com a Lyra (tarefa 259)', () => {
  it('exige sessão e leitura do dia', async () => {
    expect((await abrir(null)).status).toBe(401);
    const semPerfil = await criarUsuario('patient', 'PresencaSemPerfil');
    expect((await abrir(semPerfil)).status).toBe(409);
    expect(await contar(semPerfil.id)).toEqual([]);
  });

  it('grava uma vez por dia, no fuso do perfil e só do titular', async () => {
    const leste = await comFuso('PresencaLeste', 'Pacific/Kiritimati');
    const oeste = await comFuso('PresencaOeste', 'Pacific/Niue');
    const [primeira, repetida] = await Promise.all([
      abrir(leste),
      abrir(leste),
    ]);
    expect(primeira.status).toBe(200);
    expect(repetida.json).toMatchObject({ dias: 1 });
    expect((await abrir(oeste)).status).toBe(200);
    const [diaLeste] = await contar(leste.id);
    expect(await contar(leste.id)).toHaveLength(1);
    expect(diaLeste).toBe(dataLocal(new Date(), 'Pacific/Kiritimati'));
    const [diaOeste] = await contar(oeste.id);
    expect(diaOeste).toBe(dataLocal(new Date(), 'Pacific/Niue'));
    expect(diaOeste < diaLeste).toBe(true);
  });

  it('a pausa mantém a sequência e os dias saem na exportação', async () => {
    const pessoa = await comFuso('PresencaPausa', 'America/Sao_Paulo');
    const hoje = dataLocal(new Date(), 'America/Sao_Paulo');
    for (const atras of [2, 3])
      await executeStatement(
        'INSERT INTO dias_com_a_lyra (user_id, dia) VALUES (?, ?)',
        [pessoa.id, somarDias(hoje, -atras)]
      );
    const { json } = await abrir(pessoa);
    expect(json as SequenciaDeDias).toMatchObject({
      dias: 3,
      pausaUsada: true,
    });
    const exportado = await exportarDadosDoTitular(pessoa.id);
    expect(exportado.dias_com_a_lyra).toEqual(await contar(pessoa.id));
  });

  it('o nível de atividade acompanha o uso e não é editável (tarefa 348)', async () => {
    const pessoa = await comFuso('PresencaNivel', 'America/Sao_Paulo');
    const hoje = dataLocal(new Date(), 'America/Sao_Paulo');
    for (let atras = 1; atras <= 9; atras++)
      await executeStatement(
        'INSERT INTO dias_com_a_lyra (user_id, dia) VALUES (?, ?)',
        [pessoa.id, somarDias(hoje, -atras)]
      );
    expect((await abrir(pessoa)).status).toBe(200);
    const nivel = async () =>
      (
        await queryRows<{ activity_level: number }>(
          'SELECT activity_level FROM profiles WHERE id=?',
          [pessoa.id]
        )
      )[0].activity_level;
    // 10 dias com a Lyra em 30 → nível 3.
    expect(await nivel()).toBe(3);
    const lido = await chamar(nivelDoPerfil.GET, { usuario: pessoa });
    expect(lido).toMatchObject({ status: 200, json: { nivel: 3 } });
    expect((await chamar(nivelDoPerfil.GET, { usuario: null })).status).toBe(
      401
    );
    await expect(
      runUpdateQuery({
        table: 'profiles',
        values: { activity_level: 5 },
        filters: [{ type: 'eq', column: 'id', value: pessoa.id }],
        session: pessoa.session,
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(await nivel()).toBe(3);
  });
});
