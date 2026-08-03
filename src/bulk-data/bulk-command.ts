export const BULK_COMMANDS = [
  'NEW',
  'MERGE',
  'UPDATE',
  'DELETE',
  'IGNORE',
] as const;

export type BulkCommand = (typeof BULK_COMMANDS)[number];

export function normalizeBulkCommand(
  raw: string | null | undefined,
): BulkCommand | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return 'MERGE';
  const upper = trimmed.toUpperCase();
  if ((BULK_COMMANDS as readonly string[]).includes(upper)) {
    return upper as BulkCommand;
  }
  return null;
}
