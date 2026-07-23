import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

const CORRELATION_HEADER = 'x-request-id';

interface CorrelationStore {
  correlationId: string;
}

const storage = new AsyncLocalStorage<CorrelationStore>();

export function runWithCorrelationId<T>(
  correlationId: string,
  fn: () => T,
): T {
  return storage.run({ correlationId }, fn);
}

export function getCorrelationId(): string {
  return storage.getStore()?.correlationId ?? `corr-${randomUUID()}`;
}

export function resolveIncomingCorrelationId(
  headerValue: string | string[] | undefined,
): string {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const trimmed = raw?.trim();
  if (trimmed && /^[\w\-.:]{8,128}$/.test(trimmed)) {
    return trimmed;
  }
  return `corr-${randomUUID()}`;
}

export { CORRELATION_HEADER };
