import { loadClubData } from "@/lib/club/data";
import type { ToolCall } from "../provider/types";
import {
  CLUB_TOOL_DEFINITIONS,
  MAX_TOOL_CALLS,
  executeToolCalls,
  formatMatchDate,
} from "./club-tools";

const ctx = { data: loadClubData(), now: new Date("2026-12-09T17:00:00+01:00") };
const call = (name: string, args: unknown, id = name): ToolCall => ({
  id,
  name,
  arguments: typeof args === "string" ? args : JSON.stringify(args),
});
const run = (...calls: ToolCall[]) => executeToolCalls(calls, ctx);
const dataOf = (content: string) => JSON.parse(content);

describe("CLUB_TOOL_DEFINITIONS", () => {
  it("declara las tres herramientas con JSON Schema", () => {
    expect(CLUB_TOOL_DEFINITIONS.map((t) => t.name)).toEqual([
      "get_next_match",
      "get_training_schedule",
      "get_fees",
    ]);
    expect(CLUB_TOOL_DEFINITIONS[0]!.parameters).toMatchObject({ required: ["teamId"] });
  });
});

describe("executeToolCalls", () => {
  it("escenario 1: get_next_match devuelve el próximo partido con fecha legible", () => {
    const { results, uses } = run(call("get_next_match", { teamId: "senior-masculino" }));

    expect(uses).toEqual([
      { name: "get_next_match", label: "Próximo partido del Sénior masculino XV" },
    ]);
    expect(dataOf(results[0]!.content)).toEqual({
      equipo: "Sénior masculino XV",
      partido: {
        fecha: "domingo, 13 de diciembre de 2026, 12:00",
        rival: "CR Olivares de Jaén",
        enCasa: false,
        campo: "Campo de Las Lagunillas (ficticio), Jaén",
      },
    });
  });

  it("escenario 2: get_training_schedule devuelve días y horas del equipo", () => {
    const { results, uses } = run(call("get_training_schedule", { teamId: "escuela-sub12" }));

    expect(uses[0]!.label).toBe("Horarios de Escuela sub-12");
    expect(dataOf(results[0]!.content)[0].entrenamientos).toEqual([
      { dia: "viernes", horario: "17:30 a 19:00", lugar: "Campo Municipal Los Olivos (ficticio)" },
      { dia: "sábado", horario: "10:30 a 12:00", lugar: "Campo Municipal Los Olivos (ficticio)" },
    ]);
  });

  it("escenario 2: get_fees devuelve el importe exacto", () => {
    const { results, uses } = run(call("get_fees", { category: "senior" }));

    expect(uses).toEqual([{ name: "get_fees", label: "Cuota sénior" }]);

    expect(dataOf(results[0]!.content)).toEqual([
      {
        categoria: "senior",
        importe: "180 € por temporada",
        incluye: "Licencia federativa, seguro deportivo y camiseta de entrenamiento",
      },
    ]);
  });

  it("acepta argumentos vacíos en las herramientas con parámetros opcionales", () => {
    expect(dataOf(run(call("get_fees", "")).results[0]!.content)).toHaveLength(3);
    expect(dataOf(run(call("get_training_schedule", {})).results[0]!.content)).toHaveLength(4);
  });

  it.each([
    ["un equipo inexistente", call("get_next_match", { teamId: "veteranos" })],
    ["argumentos que no son JSON", call("get_fees", "{categoria")],
    ["una herramienta desconocida", call("delete_member", { id: 1 })],
  ])("escenario 3: con %s devuelve un error al modelo y ningún dato", (_case, badCall) => {
    const { results, uses } = run(badCall);

    expect(dataOf(results[0]!.content)).toHaveProperty("error");
    expect(uses).toEqual([]);
  });

  it("escenario 4: sin partidos pendientes devuelve null y un aviso", () => {
    const late = { ...ctx, now: new Date("2027-06-01T00:00:00Z") };

    const { results } = executeToolCalls(
      [call("get_next_match", { teamId: "senior-masculino" })],
      late,
    );

    expect(dataOf(results[0]!.content)).toEqual({
      equipo: "Sénior masculino XV",
      partido: null,
      aviso: "No quedan partidos programados esta temporada.",
    });
  });

  it(`escenario 5: ejecuta como mucho ${MAX_TOOL_CALLS} herramientas`, () => {
    const calls = Array.from({ length: 5 }, (_, i) => call("get_fees", {}, `c${i}`));

    expect(run(...calls).results).toHaveLength(MAX_TOOL_CALLS);
  });
});

describe("formatMatchDate", () => {
  it("formatea en hora de España aunque la fecha venga en otra zona", () => {
    expect(formatMatchDate("2026-12-13T11:00:00Z")).toBe("domingo, 13 de diciembre de 2026, 12:00");
  });
});
