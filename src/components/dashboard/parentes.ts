import type { StaticImageData } from 'next/image';

import maeArte from '@/assets/vinculos/mae.webp';
import paiArte from '@/assets/vinculos/pai.webp';
import irmaosMaisNovosArte from '@/assets/vinculos/irmaos-mais-novos.webp';
import irmaosMaisVelhosArte from '@/assets/vinculos/irmaos-mais-velhos.webp';
import tiosMaternosArte from '@/assets/vinculos/tios-maternos.webp';
import avosPaternosArte from '@/assets/vinculos/avos-paternos.webp';
import avosMaternosArte from '@/assets/vinculos/avos-maternos.webp';
import filhosArte from '@/assets/vinculos/filhos.webp';
import conjugeArte from '@/assets/vinculos/conjuge.webp';
import sograArte from '@/assets/vinculos/sogra.webp';
import sogroArte from '@/assets/vinculos/sogro.webp';
import netosArte from '@/assets/vinculos/netos.webp';
import type { IdDoVinculo } from '@/lib/lyra/vinculos-familiares';

/**
 * Rosto de cada vínculo (tarefas 246 e 254): ilustração em traço e
 * palavra-chave do tema, para reconhecer o parente de relance.
 */
export const JEITO_DO_VINCULO: Record<IdDoVinculo, { palavra: string }> = {
  mae: { palavra: 'Acolhimento' },
  pai: { palavra: 'Orientação' },
  'irmaos-mais-novos': { palavra: 'Parceria' },
  'irmaos-mais-velhos': { palavra: 'Rede de apoio' },
  'tios-maternos': { palavra: 'Conselho' },
  'avos-paternos': { palavra: 'Tradição' },
  'avos-maternos': { palavra: 'Raízes afetivas' },
  filhos: { palavra: 'Criação' },
  conjuge: { palavra: 'Parceria de vida' },
  sogra: { palavra: 'Família do par' },
  sogro: { palavra: 'Família do par' },
  netos: { palavra: 'Continuidade' },
};

export const ILUSTRACAO_DO_VINCULO: Record<IdDoVinculo, StaticImageData> = {
  mae: maeArte,
  pai: paiArte,
  'irmaos-mais-novos': irmaosMaisNovosArte,
  'irmaos-mais-velhos': irmaosMaisVelhosArte,
  'tios-maternos': tiosMaternosArte,
  'avos-paternos': avosPaternosArte,
  'avos-maternos': avosMaternosArte,
  filhos: filhosArte,
  conjuge: conjugeArte,
  sogra: sograArte,
  sogro: sogroArte,
  netos: netosArte,
};

/**
 * Submenu de "Parentesco" (tarefa 275): depois de "Todos", na ordem pedida
 * pelo usuário (pai, mãe, irmãos, filhos…).
 */
export const PARENTES_DO_MENU: readonly IdDoVinculo[] = [
  'pai',
  'mae',
  'irmaos-mais-velhos',
  'irmaos-mais-novos',
  'filhos',
  'conjuge',
  'avos-paternos',
  'avos-maternos',
  'tios-maternos',
  'sogro',
  'sogra',
  'netos',
];
