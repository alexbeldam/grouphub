export const UNIQUE_VIOLATION = "23505";
export const FOREIGN_KEY_VIOLATION = "23503";
export const RATE_LIMIT_MESSAGE = "RATE_LIMITED";

export interface PostgresErrorShape {
  code?: string;
  message?: string;
}

export type InsertFailure =
  "unique_violation" | "foreign_key_violation" | "rate_limited" | "unknown";

export class StoreError extends Error {
  constructor(operation: string, postgresCode: string | undefined) {
    super(`${operation} failed (${postgresCode ?? "no code"})`);
    this.name = "StoreError";
  }
}

export function classifyInsertFailure(error: PostgresErrorShape): InsertFailure {
  if (error.message === RATE_LIMIT_MESSAGE) {
    return "rate_limited";
  }
  if (error.code === UNIQUE_VIOLATION) {
    return "unique_violation";
  }
  if (error.code === FOREIGN_KEY_VIOLATION) {
    return "foreign_key_violation";
  }
  return "unknown";
}
