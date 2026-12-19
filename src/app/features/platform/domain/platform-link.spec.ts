import { addressOf, parsePlatformLinks, visibleGroups, type PlatformLink } from './platform-link';

const ARGO: PlatformLink = {
  label: 'Argo CD',
  url: 'https://argocd.example.ts.net',
  description: 'Deliveries',
  group: 'Delivery',
  adminOnly: true,
};
const GRAFANA: PlatformLink = {
  label: 'Grafana',
  url: 'https://grafana.example.ts.net',
  description: 'Dashboards',
  group: 'Observability',
  adminOnly: false,
};
const ACCOUNT: PlatformLink = {
  label: 'Your account',
  url: 'https://keycloak.example.ts.net/realms/homelab/account',
  description: '',
  group: 'Identity',
  adminOnly: false,
};

describe('platform links', () => {
  it('reads each link, with no description and not admins-only by default', () => {
    expect(
      parsePlatformLinks([
        { label: 'Grafana', url: GRAFANA.url, group: 'Observability', description: 'Dashboards' },
        { label: 'Argo CD', url: ARGO.url, group: 'Delivery', adminOnly: true },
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

  it('shows the address without the scheme', () => {
    expect(addressOf(GRAFANA)).toBe('grafana.example.ts.net');
    expect(addressOf(ACCOUNT)).toBe('keycloak.example.ts.net/realms/homelab/account');
  });
});
