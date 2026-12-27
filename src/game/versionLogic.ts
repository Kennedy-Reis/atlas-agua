/** Build id reported by a deployed version.json, or null when the payload is not one. */
export function readBuildId(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { buildId } = payload as { buildId?: unknown };
  return typeof buildId === 'string' && buildId.length > 0 ? buildId : null;
}

/**
 * Any different id counts as new, not only a later one: after a rollback the
 * published build is older and players should still move to it.
 */
export function isDifferentBuild(currentId: string, payload: unknown): boolean {
  const published = readBuildId(payload);
  return published !== null && published !== currentId;
}
