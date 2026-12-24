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

export function briefing(apps: number): string {
  if (apps === 0) return 'Every homelab UI is on the Platform page.';
  if (apps === 1)
    return 'Your app is one click away, and every homelab UI is on the Platform page.';
  return `Your ${apps} apps are one click away, and every homelab UI is on the Platform page.`;
}
