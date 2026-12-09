import rawClubData from "../../../data/club.json";
import { ClubDataError, loadClubData, parseClubData } from "./data";

/** Copia profunda de los datos reales para mutarla en cada caso. */
const clubData = () => structuredClone(rawClubData) as Record<string, unknown> & typeof rawClubData;

describe("loadClubData", () => {
  it("carga y valida data/club.json", () => {
    const data = loadClubData();

    expect(data.club.season).toBe("2026/27");
    expect(data.teams.map((team) => team.id)).toEqual([
      "senior-masculino",
      "senior-femenino",
      "escuela-sub12",
      "escuela-sub16",
    ]);
    expect(data.fees.map((fee) => fee.category).sort()).toEqual(["escuela", "senior", "socio"]);
  });

  it("tiene al menos un entrenamiento y un partido por equipo", () => {
    const data = loadClubData();

    for (const team of data.teams) {
      expect(data.trainings.some((training) => training.teamId === team.id)).toBe(true);
      expect(data.matches.some((match) => match.teamId === team.id)).toBe(true);
    }
  });

  it("solo los partidos ya jugados tienen resultado", () => {
    const data = loadClubData();
    const lastPlayed = Math.max(
      ...data.matches.filter((m) => m.result).map((m) => Date.parse(m.date)),
    );
    const firstPending = Math.min(
      ...data.matches.filter((m) => !m.result).map((m) => Date.parse(m.date)),
    );

    expect(lastPlayed).toBeLessThan(firstPending);
  });
});

describe("parseClubData", () => {
  it("rechaza un partido sin fecha nombrando el campo", () => {
    const data = clubData();
    delete (data.matches[0] as Partial<(typeof data.matches)[0]>).date;

    expect(() => parseClubData(data)).toThrow(/matches\.0\.date/);
  });

  it("rechaza fechas sin zona horaria", () => {
    const data = clubData();
    data.matches[0]!.date = "2026-09-27T12:00:00";

    expect(() => parseClubData(data)).toThrow(ClubDataError);
  });

  it("rechaza un equipo desconocido", () => {
    const data = clubData();
    data.matches[0]!.teamId = "veteranos";

    expect(() => parseClubData(data)).toThrow(/matches\.0\.teamId/);
  });

  it("rechaza un partido de un equipo que no está en teams", () => {
    const data = clubData();
    data.teams = data.teams.filter((team) => team.id !== "escuela-sub16");

    expect(() => parseClubData(data)).toThrow(/equipo inexistente: «escuela-sub16»/);
  });

  it("rechaza ids de partido duplicados", () => {
    const data = clubData();
    data.matches[1]!.id = data.matches[0]!.id;

    expect(() => parseClubData(data)).toThrow(/Partido duplicado: «sm-01»/);
  });

  it("rechaza entrenamientos que terminan antes de empezar", () => {
    const data = clubData();
    data.trainings[0]!.end = "19:00";

    expect(() => parseClubData(data)).toThrow(/trainings\.0\.end/);
  });
});
