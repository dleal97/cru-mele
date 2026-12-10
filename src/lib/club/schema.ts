import { z } from "zod";

/** Identificadores estables de equipo (ver CONTEXT.md). */
export const TEAM_IDS = [
  "senior-masculino",
  "senior-femenino",
  "escuela-sub12",
  "escuela-sub16",
] as const;
export const teamIdSchema = z.enum(TEAM_IDS);

/** Categorías de cuota. Una categoría agrupa equipos; `socio` no juega. */
export const FEE_CATEGORIES = ["senior", "escuela", "socio"] as const;
export const feeCategorySchema = z.enum(FEE_CATEGORIES);

/** Hora local en formato HH:MM de 24 horas. */
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora con formato HH:MM");

/** Fecha y hora ISO 8601 con zona horaria explícita (p. ej. +01:00). */
const zonedDateTimeSchema = z.iso.datetime({ offset: true });

export const teamSchema = z.object({
  id: teamIdSchema,
  name: z.string().min(1),
  category: feeCategorySchema.exclude(["socio"]),
  competition: z.string().min(1),
});

export const trainingSchema = z
  .object({
    teamId: teamIdSchema,
    /** Día de la semana ISO: 1 = lunes … 7 = domingo. */
    weekday: z.number().int().min(1).max(7),
    start: timeSchema,
    end: timeSchema,
    venue: z.string().min(1),
  })
  .refine((training) => training.start < training.end, {
    message: "El entrenamiento debe terminar después de empezar",
    path: ["end"],
  });

export const matchSchema = z.object({
  id: z.string().min(1),
  teamId: teamIdSchema,
  date: zonedDateTimeSchema,
  /** Rival o, en rugby 7, nombre del torneo. */
  opponent: z.string().min(1),
  home: z.boolean(),
  venue: z.string().min(1),
  /** Solo en partidos jugados. */
  result: z.string().min(1).optional(),
});

export const feeSchema = z.object({
  category: feeCategorySchema,
  amountEur: z.number().positive(),
  period: z.enum(["temporada", "año"]),
  includes: z.string().min(1),
});

export const clubSchema = z.object({
  name: z.string().min(1),
  season: z.string().regex(/^\d{4}\/\d{2}$/, "Temporada con formato 2026/27"),
  contactEmail: z.email(),
  homeVenue: z.string().min(1),
});

export const clubDataSchema = z.object({
  club: clubSchema,
  teams: z.array(teamSchema).min(1),
  trainings: z.array(trainingSchema),
  matches: z.array(matchSchema),
  fees: z.array(feeSchema).min(1),
});

export type TeamId = z.infer<typeof teamIdSchema>;
export type FeeCategory = z.infer<typeof feeCategorySchema>;
export type Team = z.infer<typeof teamSchema>;
export type Training = z.infer<typeof trainingSchema>;
export type Match = z.infer<typeof matchSchema>;
export type Fee = z.infer<typeof feeSchema>;
export type ClubData = z.infer<typeof clubDataSchema>;
