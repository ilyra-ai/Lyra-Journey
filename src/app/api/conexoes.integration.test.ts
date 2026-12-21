import { describe, expect, it } from 'vitest';

import { criarUsuario } from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import type { ConexaoDaAlma } from '@/lib/conexoes/sinastria';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { executeStatement, queryRows } from '@/lib/mysql/pool';

import { DELETE, GET as ABRIR } from './conexoes/[id]/route';
import { GET as LISTAR, POST } from './conexoes/route';

const PEDIDO = {
  outra: { apelido: 'Rafa', data: '1992-08-15' },
};

async function comNascimento(
  data: string,
  papel: 'admin' | 'patient' = 'admin'
) {
  const pessoa = await criarUsuario(papel);
  await executeStatement('UPDATE profiles SET birth_date = ? WHERE id = ?', [
    data,
    pessoa.id,
  ]);
  return pessoa;
}

describe('Conexões da Alma: rota (tarefa 166)', () => {
  it('exige sessão e devolve a leitura dos Sóis sem cache, com os dados do perfil', async () => {
    expect(
      (await chamar(POST, { usuario: null, method: 'POST', body: PEDIDO }))
        .status
    ).toBe(401);
    const pessoa = await comNascimento('1990-04-10');
    const resposta = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PEDIDO,
    });
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('cache-control')).toContain('no-store');
    const conexao = resposta.json as ConexaoDaAlma;
    expect(conexao.nivel).toBe('solar');
    expect(conexao.pessoas.map((p) => [p.rotulo, p.sol.signo])).toEqual([
      ['Você', 'Áries'],
      ['Rafa', 'Leão'],
    ]);
  });

  it('nada da outra pessoa fica legível no banco (tarefa 285)', async () => {
    const pessoa = await comNascimento('1990-04-10');
    const antes = await queryRows<{ total: number }>(
      `SELECT COUNT(*) AS total FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()`
    );
    await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: {
        ...PEDIDO,
        outra: { ...PEDIDO.outra, apelido: 'Apelido-Unico-166' },
      },
    });
    // Procura o apelido em todas as colunas de texto das tabelas do usuário.
    const colunas = await queryRows<{
      TABLE_NAME: string;
      COLUMN_NAME: string;
    }>(
      `SELECT c.TABLE_NAME, c.COLUMN_NAME
         FROM information_schema.COLUMNS c
         JOIN information_schema.COLUMNS u
           ON u.TABLE_SCHEMA = c.TABLE_SCHEMA AND u.TABLE_NAME = c.TABLE_NAME
          AND u.COLUMN_NAME = 'user_id'
        WHERE c.TABLE_SCHEMA = DATABASE()
          AND c.DATA_TYPE IN ('varchar','text','mediumtext','longtext','json')`
    );
    for (const { TABLE_NAME, COLUMN_NAME } of colunas) {
      const [achou] = await queryRows<{ total: number }>(
        `SELECT COUNT(*) AS total FROM \`${TABLE_NAME}\`
          WHERE user_id = ? AND CAST(\`${COLUMN_NAME}\` AS CHAR) LIKE ?`,
        [pessoa.id, '%Apelido-Unico-166%']
      );
      expect(Number(achou.total), `${TABLE_NAME}.${COLUMN_NAME}`).toBe(0);
    }
    expect(antes[0].total).toBeGreaterThan(0);
  });

  it('guarda a comparação cifrada, só para o titular, e reabre sem digitar (tarefa 285)', async () => {
    const pessoa = await comNascimento('1990-04-10');
    const outroAdmin = await comNascimento('1985-02-02');
    const primeira = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: {
        ...PEDIDO,
        outra: { ...PEDIDO.outra, hora: '07:45', cidadeId: 3467865 },
      },
    });
    expect(primeira.status).toBe(200);
    const { id } = primeira.json as { id: string };

    const [linha] = await queryRows<{ dados_cifrados: string }>(
      'SELECT dados_cifrados FROM almas_gemeas_do_titular WHERE id = ?',
      [id]
    );
    expect(linha.dados_cifrados).toMatch(/^v1\./);
    for (const claro of ['Rafa', '1992-08-15', '07:45', '3467865']) {
      expect(linha.dados_cifrados).not.toContain(claro);
    }

    // Volta à página: dados e leitura estão lá, iguais.
    const lista = await chamar(LISTAR, { usuario: pessoa });
    expect(lista.json).toMatchObject({
      guardadas: [
        {
          id,
          apelido: 'Rafa',
          outra: { data: '1992-08-15', hora: '07:45', cidade: { id: 3467865 } },
          titular: null,
        },
      ],
    });
    const reaberta = await chamar(ABRIR, { usuario: pessoa, params: { id } });
    expect(reaberta.status).toBe(200);
    expect(reaberta.json).toEqual(primeira.json);

    // Nem outro administrador lê, altera ou apaga.
    expect((await chamar(LISTAR, { usuario: outroAdmin })).json).toEqual({
      guardadas: [],
    });
    expect(
      (await chamar(ABRIR, { usuario: outroAdmin, params: { id } })).status
    ).toBe(404);
    expect(
      (
        await chamar(POST, {
          usuario: outroAdmin,
          method: 'POST',
          body: { ...PEDIDO, id },
        })
      ).status
    ).toBe(404);
    await chamar(DELETE, {
      usuario: outroAdmin,
      method: 'DELETE',
      params: { id },
    });

    // A exportação da própria pessoa traz os dados abertos.
    const exportacao = await exportarDadosDoTitular(pessoa.id);
    expect(exportacao.almas_gemeas.map((item) => item.apelido)).toEqual([
      'Rafa',
    ]);

    // Alterar mantém a mesma comparação; repetir os dados não duplica.
    const alterada = { data: '1992-08-16', apelido: 'Rafa' };
    for (const body of [
      { ...PEDIDO, outra: alterada, id },
      { ...PEDIDO, outra: alterada },
    ]) {
      const resposta = await chamar(POST, {
        usuario: pessoa,
        method: 'POST',
        body,
      });
      expect((resposta.json as { id: string }).id).toBe(id);
    }
    const segunda = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: { ...PEDIDO, outra: { apelido: 'Bia', data: '1991-01-01' } },
    });
    const depois = (await chamar(LISTAR, { usuario: pessoa })).json as {
      guardadas: { id: string; apelido: string }[];
    };
    expect(depois.guardadas.map((item) => item.apelido)).toEqual([
      'Bia',
      'Rafa',
    ]);

    // Só sai quando a própria pessoa apaga, e só aquela.
    await chamar(DELETE, { usuario: pessoa, method: 'DELETE', params: { id } });
    const restantes = (await chamar(LISTAR, { usuario: pessoa })).json as {
      guardadas: { id: string }[];
    };
    expect(restantes.guardadas.map((item) => item.id)).toEqual([
      (segunda.json as { id: string }).id,
    ]);
  });

  it('sem data no perfil pede a data; o ajuste só para a leitura resolve', async () => {
    const pessoa = await criarUsuario('admin');
    const semData = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PEDIDO,
    });
    expect(semData.status).toBe(422);
    const ajustada = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: { ...PEDIDO, titular: { data: '1988-01-20' } },
    });
    expect(ajustada.status).toBe(200);
    // O ajuste não muda o perfil.
    const [perfil] = await queryRows<{ birth_date: string | null }>(
      'SELECT birth_date FROM profiles WHERE id = ?',
      [pessoa.id]
    );
    expect(perfil.birth_date).toBeNull();
  });

  it('recusa campo a mais, menor de idade e cidade inexistente', async () => {
    const pessoa = await comNascimento('1990-04-10');
    const pedir = (body: unknown) =>
      chamar(POST, { usuario: pessoa, method: 'POST', body });
    // Sem caixa de consentimento (tarefa 338): o campo antigo é recusado.
    expect((await pedir({ ...PEDIDO, consentimento: true })).status).toBe(400);
    expect(
      (
        await pedir({
          ...PEDIDO,
          outra: { ...PEDIDO.outra, nomeCompleto: 'Fulano de Tal' },
        })
      ).status
    ).toBe(400);
    expect(
      (await pedir({ ...PEDIDO, outra: { data: '2012-03-03' } })).status
    ).toBe(422);
    expect(
      (
        await pedir({
          ...PEDIDO,
          outra: { data: '1992-08-15', hora: '10:00', cidadeId: 999999999 },
        })
      ).status
    ).toBe(422);
  });

  it('abre para quem não é administrador, com o plano (tarefa 375)', async () => {
    const pessoa = await comNascimento('1990-04-10', 'patient');
    const resposta = await chamar(POST, {
      usuario: pessoa,
      method: 'POST',
      body: PEDIDO,
    });
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('cache-control')).toContain('no-store');
    const lista = await chamar(LISTAR, { usuario: pessoa });
    expect(lista.status).toBe(200);
    const { guardadas } = lista.json as { guardadas: unknown[] };
    expect(guardadas).toHaveLength(1);
  });
});
