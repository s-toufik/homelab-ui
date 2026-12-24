export interface SectionPosition {
  readonly id: string;
  readonly top: number;
}

export function activeSection(
  sections: readonly SectionPosition[],
  line: number,
  atEnd: boolean,
): string | null {
  const ordered = [...sections].sort((a, b) => a.top - b.top);
  if (ordered.length === 0) return null;
  if (atEnd) return ordered[ordered.length - 1].id;
  let current = ordered[0].id;
  for (const section of ordered) {
    if (section.top <= line) current = section.id;
  }
  return current;
}
