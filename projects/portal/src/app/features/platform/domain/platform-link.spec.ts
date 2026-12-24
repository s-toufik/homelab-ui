import {
  addressOf,
  matching,
  opensHere,
  parsePlatformLinks,
  visibleGroups,
  type PlatformLink,
} from './platform-link';

const ISSUES = 'https://github.com/you/homelab-infra/issues';
const ARGO: PlatformLink = {
  label: 'Argo CD',
  url: 'https://argocd.example.ts.net',
  description: 'Deliveries',
  group: 'Delivery',
  adminOnly: true,
  issues: ISSUES,
};
const GRAFANA: PlatformLink = {
  label: 'Grafana',
  url: 'https://grafana.example.ts.net',
  description: 'Dashboards',
  group: 'Observability',
  adminOnly: false,
  issues: null,
};
const ACCOUNT: PlatformLink = {
  label: 'Your account',
  url: 'https://keycloak.example.ts.net/realms/homelab/account',
  description: '',
  group: 'Identity',
  adminOnly: false,
  issues: null,
};

describe('platform links', () => {
  it('reads each link, with no description, no issues and not admins-only by default', () => {
    expect(
      parsePlatformLinks([
        { label: 'Grafana', url: GRAFANA.url, group: 'Observability', description: 'Dashboards' },
        { label: 'Argo CD', url: ARGO.url, group: 'Delivery', adminOnly: true, issues: ISSUES },
      ]),
    ).toEqual([GRAFANA, { ...ARGO, description: '' }]);
  });

  it('refuses a body that is not a list, a link without its fields, and a plain http address', () => {
    expect(() => parsePlatformLinks({})).toThrow('must be a list');
    expect(() => parsePlatformLinks([{ label: 'Grafana', group: 'Observability' }])).toThrow(
      'Platform link 1 needs a label, a url and a group',
    );
    expect(() =>
      parsePlatformLinks([{ label: 'Grafana', url: 'http://grafana', group: 'Observability' }]),
    ).toThrow('Platform link Grafana must be an https address');
    expect(() =>
      parsePlatformLinks([
        { label: 'Grafana', url: GRAFANA.url, group: 'Observability', issues: 'ftp://x' },
      ]),
    ).toThrow('The issues of platform link Grafana must be an https address');
  });

  it('groups the links in their order, and shows admins-only links to admins only', () => {
    const links = [ARGO, GRAFANA, ACCOUNT];
    expect(visibleGroups(links, true).map(({ group }) => group)).toEqual([
      'Delivery',
      'Observability',
      'Identity',
    ]);
    expect(visibleGroups(links, false)).toEqual([
      { group: 'Observability', links: [GRAFANA] },
      { group: 'Identity', links: [ACCOUNT] },
    ]);
  });

  it('keeps the links whose name, description, group or address hold every word', () => {
    const groups = visibleGroups([ARGO, GRAFANA, ACCOUNT], true);
    expect(matching(groups, '')).toEqual(groups);
    expect(matching(groups, 'DASH')).toEqual([{ group: 'Observability', links: [GRAFANA] }]);
    expect(matching(groups, 'keycloak realms')).toEqual([{ group: 'Identity', links: [ACCOUNT] }]);
    expect(matching(groups, 'nothing here')).toEqual([]);
  });

  it('shows the address without the scheme, and knows a link on the same site', () => {
    expect(addressOf(GRAFANA)).toBe('grafana.example.ts.net');
    expect(addressOf(ACCOUNT)).toBe('keycloak.example.ts.net/realms/homelab/account');
    expect(opensHere(GRAFANA, 'https://grafana.example.ts.net')).toBe(true);
    expect(opensHere(GRAFANA, 'https://homelab.example.ts.net')).toBe(false);
  });
});
