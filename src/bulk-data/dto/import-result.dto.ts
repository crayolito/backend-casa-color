import type { BulkCommand } from '../bulk-command';
import type { SheetName } from '../bulk-sheet.constants';

export type ImportRowStatus = 'success' | 'error' | 'skipped';

export interface ImportRowResult {
  sheet: SheetName;
  row: number;
  slug: string | null;
  command: BulkCommand;
  status: ImportRowStatus;
  code?: string;
  message?: string;
}

export interface ImportResultSummary {
  total: number;
  succeeded: number;
  failed: number;
  skipped: number;
}

export interface ImportResult {
  summary: ImportResultSummary;
  rows: ImportRowResult[];
}
