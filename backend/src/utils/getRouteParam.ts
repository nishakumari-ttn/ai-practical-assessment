/** Returns a single route parameter value from Express req.params. */
export function getRouteParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}
