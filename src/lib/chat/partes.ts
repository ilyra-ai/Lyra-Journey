import { z } from 'zod';
import { FASES_DA_LUA } from '@/lib/astrology/fase-da-lua';

const numero = z.number().finite().nullable();
export const diaDoPainelSchema = z
  .object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    passos: numero,
    sono: numero,
    vfc: numero,
    prontidao: numero,
  })
  .strict();

/** Catálogo fechado: nenhuma parte contém HTML, código ou componentes arbitrários. */
export const painelDoChatSchema = z
  .object({
    tipo: z.literal('painel'),
    versao: z.literal(1),
    titulo: z.string().min(1).max(120),
    geradoEm: z.iso.datetime(),
    indisponivel: z.enum(['plano', 'sem-dados']).nullable(),
    dias: z.array(diaDoPainelSchema).max(31),
  })
  .strict();
/**
 * Ponto do mapa (tarefa 180): o cálculo de um planeta do mapa natal do
 * próprio titular, montado pelo servidor quando a pergunta vem de um ponto
 * do mapa (tarefa 187). O modelo de IA não escreve nada aqui.
 */
export const GRAHAS_DO_CHAT = [
  'sol',
  'lua',
  'marte',
  'mercurio',
  'jupiter',
  'venus',
  'saturno',
  'rahu',
  'ketu',
] as const;

export const pontoDoMapaSchema = z
  .object({
    tipo: z.literal('ponto-do-mapa'),
    versao: z.literal(1),
    graha: z.enum(GRAHAS_DO_CHAT),
    nome: z.string().min(1).max(40),
    signo: z.string().min(1).max(40),
    grau: z.string().max(12),
    nakshatra: z.string().max(40),
    pada: z.number().int().min(1).max(4),
    casa: z.number().int().min(1).max(12).nullable(),
    retrogrado: z.boolean(),
    precisaoDaHora: z.enum(['informada', 'estimada', 'desconhecida']),
    leitura: z.string().max(1200).nullable(),
    geradoEm: z.iso.datetime(),
  })
  .strict();

/**
 * Próximos dias (tarefa 147.CHAT.03): os sete dias da linha temporal do
 * painel, com o resumo dos três mapas de cada dia. Montado pelo servidor a
 * partir dos cálculos do titular; o modelo de IA não escreve nada aqui.
 */
export const MAPAS_DO_DIA = ['vedico', 'samadhi', 'quantum'] as const;
const texto = (maximo: number) => z.string().min(1).max(maximo).nullable();
export const diaSeguinteSchema = z
  .object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    tema: texto(80),
    lua: texto(160),
    sentido: texto(500),
    conselho: texto(300),
    mapas: z
      .array(
        z
          .object({
            id: z.enum(MAPAS_DO_DIA),
            nome: z.string().min(1).max(40),
            resumo: z.string().min(1).max(1500),
          })
          .strict()
      )
      .max(3),
    erro: texto(300),
  })
  .strict();
export const proximosDiasSchema = z
  .object({
    tipo: z.literal('proximos-dias'),
    versao: z.literal(1),
    geradoEm: z.iso.datetime(),
    fuso: texto(64),
    indisponivel: z.enum(['plano', 'sem-local']).nullable(),
    faltaNascimento: z.boolean(),
    dias: z.array(diaSeguinteSchema).max(7),
  })
  .strict();

/**
 * Lua de hoje (tarefa 147.CHAT.03): o mesmo dia do card "Lua de hoje" do
 * painel, com fase, signo, tithi e nakshatra e até quando cada um vale.
 */
const horario = z
  .object({
    nome: z.string().min(1).max(40),
    ate: z.string().min(1).max(40),
  })
  .strict();
export const luaDeHojeSchema = z
  .object({
    tipo: z.literal('lua-de-hoje'),
    versao: z.literal(1),
    geradoEm: z.iso.datetime(),
    indisponivel: z.enum(['plano', 'sem-local']).nullable(),
    dia: z
      .object({
        data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        local: z.string().min(1).max(120),
        fuso: z.string().min(1).max(64),
        fase: z.enum(FASES_DA_LUA),
        signo: z.string().min(1).max(40),
        paksha: z.string().min(1).max(40),
        tithi: horario,
        nakshatra: horario,
        nascerDoSol: z.string().min(1).max(10),
        porDoSol: z.string().min(1).max(10),
        pessoal: z
          .object({
            casa: z.number().int().min(1).max(12),
            chandrashtama: z.boolean(),
            tema: texto(80),
            sentido: texto(500),
            conselho: texto(300),
          })
          .strict()
          .nullable(),
        faltaHora: z.boolean(),
      })
      .strict()
      .nullable(),
  })
  .strict();

/**
 * Seu período atual (tarefa 147.CHAT.03): o dasha do card do painel.
 * Datas só com a hora informada; com hora estimada ou desconhecida o motor
 * não as mostra, e o bloco também não.
 */
const iso = z.iso.datetime().nullable();
const periodo = z
  .object({ nome: z.string().min(1).max(40), inicio: iso, fim: iso })
  .strict();
export const periodoAtualSchema = z
  .object({
    tipo: z.literal('periodo-atual'),
    versao: z.literal(1),
    geradoEm: z.iso.datetime(),
    indisponivel: z.enum(['plano', 'sem-nascimento']).nullable(),
    fuso: texto(64),
    precisaoDaHora: z
      .enum(['informada', 'estimada', 'desconhecida'])
      .nullable(),
    mahadasha: periodo.nullable(),
    antardasha: periodo.nullable(),
    proxima: periodo.nullable(),
    possiveis: z.array(z.string().min(1).max(40)).max(9),
    leitura: texto(1500),
  })
  .strict();

export const parteDoChatSchema = z.discriminatedUnion('tipo', [
  painelDoChatSchema,
  pontoDoMapaSchema,
  proximosDiasSchema,
  luaDeHojeSchema,
  periodoAtualSchema,
]);
export const LIMITE_DE_PARTES = 4;
export const partesDoChatSchema = z
  .array(parteDoChatSchema)
  .max(LIMITE_DE_PARTES);
export type PainelDoChat = z.infer<typeof painelDoChatSchema>;
export type PontoDoMapaNoChat = z.infer<typeof pontoDoMapaSchema>;
export type ProximosDiasNoChat = z.infer<typeof proximosDiasSchema>;
export type LuaDeHojeNoChat = z.infer<typeof luaDeHojeSchema>;
export type PeriodoAtualNoChat = z.infer<typeof periodoAtualSchema>;
export type ParteDoChat = z.infer<typeof parteDoChatSchema>;

/**
 * Leitura tolerante (tarefa 147.CHAT.03): na gravação o contrato é estrito
 * (`partesDoChatSchema`); na leitura, uma parte desconhecida, de versão
 * futura ou corrompida é descartada sozinha e o resto da resposta continua
 * aparecendo. Nunca devolve algo fora do catálogo.
 */
export function partesConhecidas(valor: unknown): ParteDoChat[] {
  if (!Array.isArray(valor)) return [];
  return valor.slice(0, LIMITE_DE_PARTES).flatMap((parte) => {
    const lida = parteDoChatSchema.safeParse(parte);
    return lida.success ? [lida.data] : [];
  });
}

/** Null é o histórico antigo; texto que não é JSON vira lista vazia. */
export function partesDoBanco(valor: unknown): ParteDoChat[] {
  if (valor === null || valor === undefined) return [];
  if (typeof valor !== 'string') return partesConhecidas(valor);
  try {
    return partesConhecidas(JSON.parse(valor));
  } catch {
    return [];
  }
}
