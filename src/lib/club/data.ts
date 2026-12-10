import rawClubData from "../../../data/club.json";
import { clubDataSchema, type ClubData } from "./schema";

/** Error de datos del club: nombra el campo o la referencia que falla. */
export class ClubDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClubDataError";
  }
}

/**
 * Valida datos del club contra el schema y su integridad referencial.
 * Es pura: no lee ficheros, para poder probarla con datos de ejemplo.
 */
export function parseClubData(raw: unknown): ClubData {
  const parsed = clubDataSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path.join(".") || "(raíz)";
    throw new ClubDataError(`data/club.json inválido en «${path}»: ${issue?.message}`);
  }

  const data = parsed.data;
  const teamIds = new Set(data.teams.map((team) => team.id));

  const duplicatedTeam = findDuplicate(data.teams.map((team) => team.id));
  if (duplicatedTeam) throw new ClubDataError(`Equipo duplicado: «${duplicatedTeam}»`);

  const duplicatedMatch = findDuplicate(data.matches.map((match) => match.id));
  if (duplicatedMatch) throw new ClubDataError(`Partido duplicado: «${duplicatedMatch}»`);

  for (const training of data.trainings) {
    if (!teamIds.has(training.teamId)) {
      throw new ClubDataError(`Entrenamiento de un equipo inexistente: «${training.teamId}»`);
    }
  }
  for (const match of data.matches) {
    if (!teamIds.has(match.teamId)) {
      throw new ClubDataError(`Partido «${match.id}» de un equipo inexistente: «${match.teamId}»`);
    }
  }

  return data;
}

let cache: ClubData | undefined;

/** Datos del club de `data/club.json`, validados una vez por proceso. */
export function loadClubData(): ClubData {
  cache ??= parseClubData(rawClubData);
  return cache;
}

function findDuplicate(values: string[]): string | undefined {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) return value;
    seen.add(value);
  }
  return undefined;
}
