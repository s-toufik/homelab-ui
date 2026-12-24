export const APPS_GROUP = 'Apps';

export interface PlatformLink {
  readonly label: string;
  readonly url: string;
  readonly description: string;
  readonly group: string;
  readonly adminOnly: boolean;
  readonly issues: string | null;
}

export interface PlatformGroup {
  readonly group: string;
  readonly links: readonly PlatformLink[];
}

export function parsePlatformLinks(body: unknown): PlatformLink[] {
  if (!Array.isArray(body)) throw new Error('The platform links must be a list');
  return body.map(parsePlatformLink);
}

function parsePlatformLink(entry: unknown, index: number): PlatformLink {
  const { label, url, description, group, adminOnly, issues } = (entry ?? {}) as Record<
    string,
    unknown
  >;
  if (!isText(label) || !isText(url) || !isText(group)) {
    throw new Error(`Platform link ${index + 1} needs a label, a url and a group`);
  }
  if (!isHttps(url)) throw new Error(`Platform link ${label} must be an https address`);
  if (issues !== undefined && issues !== null && !(isText(issues) && isHttps(issues))) {
    throw new Error(`The issues of platform link ${label} must be an https address`);
  }
  return {
    label,
    url,
    group,
    description: isText(description) ? description : '',
    adminOnly: adminOnly === true,
    issues: isText(issues) ? issues : null,
  };
}

export function visibleGroups(links: readonly PlatformLink[], isAdmin: boolean): PlatformGroup[] {
  const groups = new Map<string, PlatformLink[]>();
  for (const link of links) {
    if (link.adminOnly && !isAdmin) continue;
    groups.set(link.group, [...(groups.get(link.group) ?? []), link]);
  }
  return [...groups].map(([group, grouped]) => ({ group, links: grouped }));
}

export function matching(groups: readonly PlatformGroup[], query: string): PlatformGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...groups];
  return groups
    .map(({ group, links }) => ({
      group,
      links: links.filter((link) => {
        const text = [link.label, link.description, link.group, addressOf(link)]
          .join(' ')
          .toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter(({ links }) => links.length > 0);
}

export function addressOf(link: PlatformLink): string {
  const { host, pathname } = new URL(link.url);
  return pathname === '/' ? host : `${host}${pathname}`;
}

export function opensHere(link: PlatformLink, origin: string): boolean {
  return new URL(link.url).origin === origin;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}
