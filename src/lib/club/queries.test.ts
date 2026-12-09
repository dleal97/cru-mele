import { loadClubData } from "./data";
import { findFees, findNextMatch, findTrainings } from "./queries";

const data = loadClubData();
const now = new Date("2026-12-09T17:00:00+01:00");

describe("findNextMatch", () => {
  it("devuelve el primer partido futuro del equipo", () => {
    const { team, match } = findNextMatch(data, "senior-masculino", now);

    expect(team.name).toBe("Sénior masculino XV");
    expect(match).toMatchObject({
      id: "sm-06",
      opponent: "CR Olivares de Jaén",
      date: "2026-12-13T12:00:00+01:00",
      home: false,
    });
  });

  it("incluye un partido que empieza justo ahora", () => {
    const kickoff = new Date("2026-12-13T12:00:00+01:00");

    expect(findNextMatch(data, "senior-masculino", kickoff).match?.id).toBe("sm-06");
  });

  it("devuelve null si el equipo no tiene partidos pendientes", () => {
    expect(findNextMatch(data, "escuela-sub12", new Date("2027-06-01T00:00:00Z")).match).toBeNull();
  });
});

describe("findTrainings", () => {
  it("devuelve los entrenamientos de un equipo ordenados por día", () => {
    const [sub12] = findTrainings(data, "escuela-sub12");

    expect(sub12!.trainings.map((t) => [t.weekday, t.start, t.end])).toEqual([
      [5, "17:30", "19:00"],
      [6, "10:30", "12:00"],
    ]);
  });

  it("devuelve todos los equipos si no se indica ninguno", () => {
    expect(findTrainings(data).map((t) => t.team.id)).toHaveLength(4);
  });
});

describe("findFees", () => {
  it("filtra por categoría o devuelve todas", () => {
    expect(findFees(data, "senior")).toEqual([expect.objectContaining({ amountEur: 180 })]);
    expect(findFees(data)).toHaveLength(3);
  });
});
