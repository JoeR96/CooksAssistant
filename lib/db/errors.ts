/** Postgres refused the change because another row still points at this one, or the target row is missing. */
export function isForeignKeyError(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (e.code === "23503") return true;
  }
  return false;
}
