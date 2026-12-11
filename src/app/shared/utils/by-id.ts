export interface Identified {
  readonly id: string;
}

export function replaceById<T extends Identified>(items: readonly T[], item: T): T[] {
  return items.map((candidate) => (candidate.id === item.id ? item : candidate));
}

export function withoutId<T extends Identified>(items: readonly T[], id: string): T[] {
  return items.filter((candidate) => candidate.id !== id);
}
