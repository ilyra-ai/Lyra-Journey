import type { ChandraBala, TaraBala } from '@/lib/astrology/dia-pessoal';

/**
 * Clima do dia da pessoa (tarefa 381), mostrado como ícone na pílula da
 * data do Início. Vem da mesma análise do "Hoje é dia de…": o Tara Bala
 * (nakshatra do dia contado do natal) e o Chandra Bala (signo da Lua do dia
 * contado da Lua natal), com o Chandrashtama como o ponto mais delicado.
 *
 * - maravilhoso (estrela): Parama Mitra, ou Tara favorável com a Lua do dia
 *   também favorável;
 * - bom (sol): o restante dos dias favoráveis ou neutros;
 * - ruim (chuva): Tara desfavorável, ou Tara neutro com a Lua desfavorável;
 * - péssimo (tempestade): Chandrashtama ou Naidhana (desgaste).
 */
export type ClimaDoDia = 'maravilhoso' | 'bom' | 'ruim' | 'pessimo';

export const ROTULO_DO_CLIMA: Record<ClimaDoDia, string> = {
  maravilhoso: 'Dia maravilhoso para você',
  bom: 'Dia bom para você',
  ruim: 'Dia que pede cuidado',
  pessimo: 'Dia delicado: vá com calma',
};

export function climaDoDia(pessoal: {
  tara: Pick<TaraBala, 'qualidade' | 'nome'>;
  chandra: Pick<ChandraBala, 'qualidade' | 'chandrashtama'>;
}): ClimaDoDia {
  const { tara, chandra } = pessoal;
  if (chandra.chandrashtama || tara.nome === 'Naidhana') return 'pessimo';
  if (tara.qualidade === 'desfavoravel') return 'ruim';
  if (tara.nome === 'Parama Mitra') return 'maravilhoso';
  if (tara.qualidade === 'favoravel' && chandra.qualidade === 'favoravel')
    return 'maravilhoso';
  if (chandra.qualidade === 'desfavoravel') return 'ruim';
  return 'bom';
}
