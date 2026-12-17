const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function partOfDay(hour: number): string {
  if (hour < 5) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function dateLine(now: Date): string {
  return `${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]}`;
}

export function greeting(now: Date, name: string): string {
  const hello = now.getHours() < 5 ? 'Good night' : `Good ${partOfDay(now.getHours())}`;
  return name ? `${hello}, ${name}.` : `${hello}.`;
}

export function displayName(username: string | undefined): string {
  if (!username) return '';
  const first = username.split(/[._-]/)[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export interface BriefingFacts {
  readonly waiting: readonly { agent: string }[];
  readonly apps: { readonly online: number; readonly total: number } | null;
}

export function briefing(facts: BriefingFacts): string[] {
  const sentences: string[] = [];
  const waiting = facts.waiting;
  if (waiting.length === 1) sentences.push(`${waiting[0].agent} has a plan waiting for you.`);
  else if (waiting.length > 1) sentences.push(`${waiting.length} plans are waiting for you.`);

  const apps = facts.apps;
  if (apps?.total) {
    sentences.push(
      apps.online === apps.total
        ? `All ${apps.total} apps answer.`
        : `${apps.online} of ${apps.total} apps answer.`,
    );
  }
  if (!sentences.length)
    sentences.push('Nothing is waiting for you. Ask anything with the field above.');
  return sentences;
}
