import type { LinhaDoMapa } from '@/lib/astrology/inovacoes/linguagem';

export type Tipo =
  'transitos' | 'd9' | 'd10' | 'astrocartografia' | 'retornos' | 'eclipses';

export interface Transito {
  utc: string;
  transito: string;
  natal: string;
  aspecto: string;
  longitudeNatal: number;
  movimento: 'direto' | 'retrogrado';
}

export interface Eclipse {
  tipo: 'solar' | 'lunar';
  classificacao: string;
  utc: string;
  visivel: boolean;
  obscuracao: number | null;
}

export interface Retorno {
  instanteUtc: string;
  longitudeDoRetorno: number;
  ascendente: number;
  planetas: { planeta: string; longitude: number; casa: number }[];
}

export interface Divisional {
  graha: string;
  nomeDoSigno: string;
  casa: number | null;
  porcao: number;
  vargottama: boolean;
}

export interface Resultado {
  limite?: string;
  eventos?: (Transito | Eclipse)[];
  retornos?: Retorno[];
  planetas?: Divisional[];
  ascendente?: { nomeDoSigno: string } | null;
  linhas?: LinhaDoMapa[];
  comparacao?: {
    ascendenteOriginal: number;
    ascendenteRelocado: number;
    localConsultado: { latitude: number; longitude: number };
  };
}
