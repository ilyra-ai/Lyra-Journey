import { describe, expect, it } from 'vitest';

import { buscarCidades } from '@/lib/geo/cidades';
import { exportarDadosDoTitular } from '@/lib/lgpd/conta';
import { executeStatement, queryRows } from '@/lib/mysql/pool';
import { criarUsuario } from '../../../tests/integration/fixtures';
import { chamar } from '../../../tests/integration/http';
import { DELETE, GET, PUT } from './parentesco/[vinculo]/route';

interface Corpo {
  dados: {
    nome: string | null;
    data: string | null;
    hora: string | null;
    cidade: { id: number; rotulo: string } | null;
  } | null;
  cruzamento: { estado: string; resultado?: { conflitos: unknown[] } };
}

// Nascimentos fictícios, só para o teste.
const NOME = 'Parente Fictício de Teste';

describe('dados do parente e cruzamento dos mapas (tarefa 257)', () => {
  it('salva cifrado, cruza, isola por titular, exporta e apaga', async () => {
    const titular = await criarUsuario('patient', 'Titular');
    const outro = await criarUsuario('patient', 'Outro');
    const [cidade] = buscarCidades('sao paulo');
    const params = { vinculo: 'mae' };

    // Sem sessão: recusado.
    const anonimo = await chamar(GET, { usuario: null, params });
    expect(anonimo.status).toBe(401);
    // Vínculo desconhecido.
    const desconhecido = await chamar(GET, {
      usuario: titular,
      params: { vinculo: 'primo' },
    });
    expect(desconhecido.status).toBe(404);

    // Nada salvo ainda.
    const vazio = await chamar(GET, { usuario: titular, params });
    expect(vazio.status).toBe(200);
    expect(vazio.json).toMatchObject({
      dados: null,
      cruzamento: { estado: 'falta-data-do-parente' },
    });

    // Só o nome: salva, mas ainda sem cruzamento.
    const soNome = await chamar(PUT, {
      usuario: titular,
      method: 'PUT',
      params,
      body: { nome: NOME, data: null, hora: null, cidadeId: null },
    });
    expect(soNome.status).toBe(200);
    expect((soNome.json as Corpo).dados?.nome).toBe(NOME);

    // Payload inválido e data futura.
    const invalido = await chamar(PUT, {
      usuario: titular,
      method: 'PUT',
      params,
      body: { nome: NOME, data: null, hora: '99:99', cidadeId: null },
    });
    expect(invalido.status).toBe(400);
    const futuro = await chamar(PUT, {
      usuario: titular,
      method: 'PUT',
      params,
      body: { nome: NOME, data: '2999-01-01', hora: null, cidadeId: null },
    });
    expect(futuro.status).toBe(400);

    // Com data, mas sem o mapa do titular.
    const semPerfil = await chamar(PUT, {
      usuario: titular,
      method: 'PUT',
      params,
      body: {
        nome: NOME,
        data: '1962-05-14',
        hora: '08:15',
        cidadeId: cidade.id,
      },
    });
    expect((semPerfil.json as Corpo).cruzamento.estado).toBe(
      'falta-mapa-do-titular'
    );

    await executeStatement(
      `UPDATE profiles SET birth_date='1990-12-01', birth_time='10:30',
       birth_location='São Paulo', birth_latitude=-23.5505,
       birth_longitude=-46.6333, birth_timezone='America/Sao_Paulo' WHERE id=?`,
      [titular.id]
    );
    const pronto = await chamar(GET, { usuario: titular, params });
    const corpo = pronto.json as Corpo;
    expect(corpo.cruzamento.estado).toBe('pronto');
    expect(corpo.dados).toMatchObject({
      nome: NOME,
      data: '1962-05-14',
      hora: '08:15',
      cidade: { id: cidade.id },
    });
    // A resposta não traz o mapa do parente.
    expect(JSON.stringify(corpo)).not.toMatch(/planetas|lagna|longitude/);

    // No banco, nada legível: nome, data e hora estão cifrados.
    const [linha] = await queryRows<{ dados_cifrados: string }>(
      'SELECT dados_cifrados FROM parentes_do_titular WHERE user_id = ? AND vinculo_id = ?',
      [titular.id, 'mae']
    );
    expect(linha.dados_cifrados).toMatch(/^v1\./);
    for (const claro of [NOME, '1962-05-14', '08:15', String(cidade.id)]) {
      expect(linha.dados_cifrados).not.toContain(claro);
    }

    // Outra conta não enxerga o parente do titular.
    const intruso = await chamar(GET, { usuario: outro, params });
    expect((intruso.json as Corpo).dados).toBeNull();
    // Nem copiando o valor cifrado para a própria conta: a chave é do titular.
    await executeStatement(
      'INSERT INTO parentes_do_titular (user_id, vinculo_id, dados_cifrados) VALUES (?, ?, ?)',
      [outro.id, 'mae', linha.dados_cifrados]
    );
    const copiado = await chamar(GET, { usuario: outro, params });
    expect((copiado.json as Corpo).dados).toBeNull();
    // Nem trocando de vínculo dentro da mesma conta.
    await executeStatement(
      'INSERT INTO parentes_do_titular (user_id, vinculo_id, dados_cifrados) VALUES (?, ?, ?)',
      [titular.id, 'pai', linha.dados_cifrados]
    );
    const outroVinculo = await chamar(GET, {
      usuario: titular,
      params: { vinculo: 'pai' },
    });
    expect((outroVinculo.json as Corpo).dados).toBeNull();

    // A exportação LGPD do próprio titular traz o parente aberto.
    const exportacao = await exportarDadosDoTitular(titular.id);
    const mae = exportacao.parentes.find((p) => p.vinculo_id === 'mae');
    expect(mae?.dados?.nome).toBe(NOME);

    // Todos os campos vazios apagam; DELETE também.
    const limpo = await chamar(PUT, {
      usuario: titular,
      method: 'PUT',
      params,
      body: { nome: '  ', data: null, hora: null, cidadeId: null },
    });
    expect((limpo.json as Corpo).dados).toBeNull();
    const apagado = await chamar(DELETE, {
      usuario: titular,
      method: 'DELETE',
      params: { vinculo: 'pai' },
    });
    expect(apagado.status).toBe(200);
    const restantes = await queryRows<{ vinculo_id: string }>(
      'SELECT vinculo_id FROM parentes_do_titular WHERE user_id = ?',
      [titular.id]
    );
    expect(restantes).toEqual([]);
  });
});
