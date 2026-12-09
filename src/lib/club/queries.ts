import type { ClubData, FeeCategory, Match, Team, TeamId, Training } from "./schema";

/**
 * Consultas de solo lectura sobre los datos del club. Puras: reciben los
 * datos y el momento actual, así los tests fijan el reloj.
 */

export interface NextMatch {
  team: Team;
  match: Match | null;
}

/** Primer partido del equipo con fecha igual o posterior a `now`. */
export function findNextMatch(data: ClubData, teamId: TeamId, now: Date): NextMatch {
  const team = findTeam(data, teamId);
  const match =
    data.matches
      .filter((m) => m.teamId === teamId && Date.parse(m.date) >= now.getTime())
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0] ?? null;
  return { team, match };
}

export interface TeamTrainings {
  team: Team;
  trainings: Training[];
}

/** Entrenamientos de un equipo, o de todos si no se indica, ordenados por día. */
export function findTrainings(data: ClubData, teamId?: TeamId): TeamTrainings[] {
  const teams = teamId ? [findTeam(data, teamId)] : data.teams;
  return teams.map((team) => ({
    team,
    trainings: data.trainings
      .filter((t) => t.teamId === team.id)
      .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
  }));
}

/** Cuotas de una categoría, o todas si no se indica. */
export function findFees(data: ClubData, category?: FeeCategory) {
  return category ? data.fees.filter((fee) => fee.category === category) : data.fees;
}

function findTeam(data: ClubData, teamId: TeamId): Team {
  const team = data.teams.find((t) => t.id === teamId);
  if (!team) throw new Error(`Equipo desconocido: ${teamId}`);
  return team;
}
