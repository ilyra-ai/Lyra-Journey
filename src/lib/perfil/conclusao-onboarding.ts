import { z } from 'zod';
import { apelidoSchema } from './apelido';

export function idadeDoNascimento(data: string, hoje = new Date()) {
  const [ano, mes, dia] = data.split('-').map(Number);
  return (
    hoje.getUTCFullYear() -
    ano -
    Number(
      hoje.getUTCMonth() + 1 < mes ||
        (hoje.getUTCMonth() + 1 === mes && hoje.getUTCDate() < dia)
    )
  );
}
export const conclusaoOnboardingSchema = z
  .object({
    first_name: z.string().trim().min(2).max(120),
    last_name: z.string().trim().min(2).max(120),
    nickname: apelidoSchema.nullable().optional(),
    birth_date: z.iso.date().refine((v) => {
      const age = idadeDoNascimento(v);
      return age >= 13 && age <= 120;
    }, 'Informe uma data de nascimento correspondente a uma idade entre 13 e 120 anos.'),
    birth_time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    /**
     * Para quem não sabe a hora: início (UTC) da janela escolhida entre as do
     * dia de nascimento. O servidor calcula a hora e a grava como estimada.
     */
    birth_time_window: z.iso.datetime().optional(),
    /** Resposta explícita de quem não sabe a hora (tarefa 283). */
    birth_time_unknown: z.literal(true).optional(),
    birth_city_id: z.number().int().positive(),
    residence_city_id: z
      .number({ error: 'Informe a cidade onde você mora.' })
      .int()
      .positive(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not-to-say']).optional(),
    activity_level: z.number().int().min(1).max(5).optional(),
    consent: z.literal(true, {
      error: 'Confirme o consentimento para concluir.',
    }),
  })
  .strict()
  .refine(
    (v) =>
      [v.birth_time, v.birth_time_window, v.birth_time_unknown].filter(Boolean)
        .length === 1,
    {
      error:
        'Informe a hora de nascimento, escolha um horário aproximado ou diga que não sabe.',
      path: ['birth_time'],
    }
  );
