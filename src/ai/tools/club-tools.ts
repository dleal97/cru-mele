import { z } from "zod";
import type { ToolUse } from "@/lib/chat-contract";
import { findFees, findNextMatch, findTrainings } from "@/lib/club/queries";
import { FEE_CATEGORIES, TEAM_IDS, type ClubData } from "@/lib/club/schema";
import type { ToolCall, ToolDefinition } from "../provider/types";

/** Máximo de herramientas por pregunta: acota coste y abuso. */
export const MAX_TOOL_CALLS = 3;

const TEAM_DESCRIPTION =
  "Equipo: senior-masculino (rugby XV, hombres), senior-femenino (rugby 7, mujeres), escuela-sub12 (niños de 6 a 11 años), escuela-sub16 (de 12 a 15 años).";

const FEE_CATEGORY_NAMES = { senior: "sénior", escuela: "escuela", socio: "socio" } as const;

const WEEKDAYS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export interface ToolContext {
  data: ClubData;
  now: Date;
}

/** Resultado de una herramienta tal como se le da al modelo. */
export interface ToolResult {
  name: string;
  /** JSON con los datos o con `{ error }` si la llamada no era válida. */
  content: string;
}

interface ClubTool<A extends z.ZodType> {
  definition: ToolDefinition;
  args: A;
  run: (args: z.infer<A>, ctx: ToolContext) => { data: unknown; label: string };
}

const tool = <A extends z.ZodType>(t: ClubTool<A>) => t;

const CLUB_TOOLS = {
  get_next_match: tool({
    definition: {
      name: "get_next_match",
      description: "Próximo partido de un equipo del club: fecha, hora, rival y campo.",
      parameters: {
        type: "object",
        properties: {
          teamId: { type: "string", enum: [...TEAM_IDS], description: TEAM_DESCRIPTION },
        },
        required: ["teamId"],
      },
    },
    args: z.object({ teamId: z.enum(TEAM_IDS) }),
    run: ({ teamId }, { data, now }) => {
      const { team, match } = findNextMatch(data, teamId, now);
      return {
        label: `Próximo partido del ${team.name}`,
        data: {
          equipo: team.name,
          partido: match && {
            fecha: formatMatchDate(match.date),
            rival: match.opponent,
            enCasa: match.home,
            campo: match.venue,
          },
          aviso: match ? undefined : "No quedan partidos programados esta temporada.",
        },
      };
    },
  }),

  get_training_schedule: tool({
    definition: {
      name: "get_training_schedule",
      description:
        "Días, horas y lugar de entrenamiento de un equipo. Sin teamId devuelve todos los equipos.",
      parameters: {
        type: "object",
        properties: {
          teamId: { type: "string", enum: [...TEAM_IDS], description: TEAM_DESCRIPTION },
        },
      },
    },
    args: z.object({ teamId: z.enum(TEAM_IDS).optional() }),
    run: ({ teamId }, { data }) => {
      const schedules = findTrainings(data, teamId);
      return {
        label: teamId ? `Horarios de ${schedules[0]!.team.name}` : "Horarios de todos los equipos",
        data: schedules.map(({ team, trainings }) => ({
          equipo: team.name,
          entrenamientos: trainings.map((t) => ({
            dia: WEEKDAYS[t.weekday],
            horario: `${t.start} a ${t.end}`,
            lugar: t.venue,
          })),
        })),
      };
    },
  }),

  get_fees: tool({
    definition: {
      name: "get_fees",
      description:
        "Importe de la cuota y lo que incluye. Categorías: senior (jugadores adultos), escuela (menores), socio (aficionados). Sin category devuelve todas.",
      parameters: {
        type: "object",
        properties: { category: { type: "string", enum: [...FEE_CATEGORIES] } },
      },
    },
    args: z.object({ category: z.enum(FEE_CATEGORIES).optional() }),
    run: ({ category }, { data }) => ({
      label: category ? `Cuota ${FEE_CATEGORY_NAMES[category]}` : "Cuotas del club",
      data: findFees(data, category).map((fee) => ({
        categoria: fee.category,
        importe: `${fee.amountEur} € por ${fee.period}`,
        incluye: fee.includes,
      })),
    }),
  }),
};

type ToolName = keyof typeof CLUB_TOOLS;

/** Definiciones para el parámetro `tools` de la llamada al modelo. */
export const CLUB_TOOL_DEFINITIONS: ToolDefinition[] = Object.values(CLUB_TOOLS).map(
  (t) => t.definition,
);

/**
 * Ejecuta las herramientas pedidas por el modelo. Nunca lanza: una llamada
 * inválida devuelve `{ error }` al modelo y no cuenta como dato consultado.
 */
export function executeToolCalls(
  calls: ToolCall[],
  ctx: ToolContext,
): { results: ToolResult[]; uses: ToolUse[] } {
  const results: ToolResult[] = [];
  const uses: ToolUse[] = [];

  for (const call of calls.slice(0, MAX_TOOL_CALLS)) {
    const outcome = runTool(call, ctx);
    results.push({ name: call.name, content: JSON.stringify(outcome.data) });
    if (outcome.label) uses.push({ name: call.name, label: outcome.label });
  }
  return { results, uses };
}

function runTool(call: ToolCall, ctx: ToolContext): { data: unknown; label?: string } {
  if (!(call.name in CLUB_TOOLS)) {
    return { data: { error: `La herramienta ${call.name} no existe.` } };
  }
  const clubTool = CLUB_TOOLS[call.name as ToolName];
  const args = clubTool.args.safeParse(parseJson(call.arguments));
  if (!args.success) {
    return { data: { error: `Argumentos no válidos para ${call.name}.` } };
  }
  // El tipo de `args.data` depende de la herramienta; zod ya lo ha validado.
  return (clubTool.run as (a: unknown, c: ToolContext) => { data: unknown; label: string })(
    args.data,
    ctx,
  );
}

function parseJson(text: string): unknown {
  try {
    return text.trim() === "" ? {} : JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** «domingo, 13 de diciembre de 2026, 12:00» en hora de España. */
export function formatMatchDate(isoDate: string): string {
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid",
  }).format(new Date(isoDate));
}
