export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function formatUserLabel(name: string, role: string): string {
  return `${name} (${role})`;
}
