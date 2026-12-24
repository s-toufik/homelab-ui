import type { FieldSpec } from './card-catalog';

export type PairEntry = Readonly<Record<string, string>>;

export function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : String(value);
}

export function numberOf(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function pairsOf(value: unknown, field: FieldSpec): PairEntry[] {
  const [first, second] = field.pair ?? ['key', 'value'];
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null,
    )
    .map((entry) => ({ [first]: textOf(entry[first]), [second]: textOf(entry[second]) }));
}

export function withPair(
  pairs: readonly PairEntry[],
  index: number,
  name: string,
  text: string,
): PairEntry[] {
  return pairs.map((entry, i) => (i === index ? { ...entry, [name]: text } : entry));
}

export function emptyPair(field: FieldSpec): PairEntry {
  const [first, second] = field.pair ?? ['key', 'value'];
  return { [first]: '', [second]: '' };
}
