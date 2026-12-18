import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { criarUsuario } from '../../../../tests/integration/fixtures';
import { executeStatement } from '@/lib/mysql/pool';
import { concluirTurno, iniciarTurno, lerConversa } from '@/lib/chat/servico';
import { montarProximosDiasDoChat } from '@/lib/chat/proximos-dias';
import { montarLuaDeHojeDoChat } from '@/lib/chat/lua-de-hoje';
import { montarPeriodoAtualDoChat } from '@/lib/chat/periodo-atual';
import type { ParteDoChat } from '@/lib/chat/partes';
import { excluirConta } from '@/lib/lgpd/conta';

function dias(parte: ParteDoChat | undefined) {
  if (parte?.tipo !== 'proximos-dias')
    throw new Error('Esperava o bloco dos próximos dias.');
  return parte;
}

describe('próximos dias e Lua de hoje com persistência real (tarefa 147.CHAT.03)', () => {
  it('monta os dias do titular, grava, reabre e ignora parte desconhecida', async () => {
    const dono = await criarUsuario('admin');
    await executeStatement(
      `UPDATE profiles SET birth_date = '1990-06-15', birth_time = '14:30',
         birth_location = 'São Paulo, SP', birth_latitude = -23.5505,
         birth_longitude = -46.6333, birth_timezone = 'America/Sao_Paulo',
         residence_location = 'São Paulo, SP', residence_latitude = -23.5505,
         residence_longitude = -46.6333, residence_timezone = 'America/Sao_Paulo'
       WHERE id = ?`,
      [dono.id]
    );
    const partes = await montarProximosDiasDoChat(
      dono.id,
      new Date('2026-12-18T15:00:00Z')
    );
    const bloco = dias(partes[0]);
    expect(bloco.indisponivel).toBeNull();
    expect(bloco.dias).toHaveLength(7);
    expect(bloco.dias[0].data).toBe('2026-12-18');
    expect(bloco.dias[0].mapas.map((mapa) => mapa.id)).toEqual([
      'vedico',
      'samadhi',
      'quantum',
    ]);

    const pedido = {
      conversationId: randomUUID(),
      turnId: randomUUID(),
      query: 'Como vão ser os próximos dias?',
    };
    const turno = await iniciarTurno(dono.id, pedido);
    await concluirTurno(
      dono.id,
      turno,
      'Veja seus próximos dias.',
      false,
      null,
      false,
      partes
    );
    expect(
      (await lerConversa(dono.id, pedido.conversationId)).turnos[0].partes
    ).toEqual(partes);

    // Uma parte que esta versão não conhece não derruba a conversa.
    await executeStatement(
      'UPDATE chat_turns SET response_parts = ? WHERE id = ?',
      [
        JSON.stringify([{ tipo: 'grafico-3d', versao: 9 }, ...partes]),
        pedido.turnId,
      ]
    );
    expect(
      (await lerConversa(dono.id, pedido.conversationId)).turnos[0].partes
    ).toEqual(partes);
    // A Lua de hoje usa o mesmo primeiro dia do painel.
    const [lua] = await montarLuaDeHojeDoChat(
      dono.id,
      new Date('2026-12-18T15:00:00Z')
    );
    if (lua?.tipo !== 'lua-de-hoje') throw new Error('Esperava a Lua de hoje.');
    expect(lua.dia?.data).toBe('2026-12-18');
    expect(lua.dia?.signo).toBe(
      bloco.dias[0].lua?.match(/^Lua em ([^·]+) ·/)?.[1].trim()
    );
    // O período atual vem do mesmo mapa gravado do titular.
    const [periodo] = await montarPeriodoAtualDoChat(
      dono.id,
      new Date('2026-12-18T15:00:00Z')
    );
    if (periodo?.tipo !== 'periodo-atual')
      throw new Error('Esperava o período atual.');
    expect(periodo.indisponivel).toBeNull();
    expect(periodo.mahadasha?.inicio).toMatch(/^\d{4}-/);
    await excluirConta(dono.id);
  });

  it('diz que falta a cidade quando o perfil não tem local', async () => {
    const sem = await criarUsuario('admin');
    await executeStatement(
      `UPDATE profiles SET birth_location = NULL, birth_latitude = NULL,
         birth_longitude = NULL, birth_timezone = NULL, residence_location = NULL,
         residence_latitude = NULL, residence_longitude = NULL,
         residence_timezone = NULL WHERE id = ?`,
      [sem.id]
    );
    const bloco = dias((await montarProximosDiasDoChat(sem.id))[0]);
    expect(bloco.indisponivel).toBe('sem-local');
    expect(bloco.dias).toEqual([]);
    const [lua] = await montarLuaDeHojeDoChat(sem.id);
    expect(lua).toMatchObject({
      tipo: 'lua-de-hoje',
      indisponivel: 'sem-local',
      dia: null,
    });
    await excluirConta(sem.id);
  });
});
