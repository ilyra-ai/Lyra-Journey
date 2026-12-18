/**
 * Fase da Lua pelo tithi do dia: Purnima é a cheia, Amavasya a nova; no
 * resto, a quinzena clara (Shukla) é crescente e a escura, minguante. Usada
 * pelo card "Lua de hoje" do painel e pelo bloco do chat (147.CHAT.03).
 */
export const FASES_DA_LUA = [
  'Cheia',
  'Nova',
  'Crescente',
  'Minguante',
] as const;
export type FaseDaLua = (typeof FASES_DA_LUA)[number];

export function faseDaLua(tithi: { nome: string; paksha: string }): FaseDaLua {
  if (tithi.nome === 'Purnima') return 'Cheia';
  if (tithi.nome === 'Amavasya') return 'Nova';
  return tithi.paksha === 'Shukla Paksha' ? 'Crescente' : 'Minguante';
}
