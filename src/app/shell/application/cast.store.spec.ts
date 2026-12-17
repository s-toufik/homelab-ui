import { TestBed } from '@angular/core/testing';
import { preferencesFixture } from '@shared/testing/preferences.testing';
import { CastStore } from './cast.store';
import { COLOR_SCHEME_QUERY, ThemeStore } from './theme.store';

function setup() {
  const preferences = preferencesFixture();
  TestBed.configureTestingModule({
    providers: [...preferences.providers, { provide: COLOR_SCHEME_QUERY, useValue: null }],
  });
  return { store: TestBed.inject(CastStore), theme: TestBed.inject(ThemeStore), ...preferences };
}

describe('CastStore', () => {
  it('matches the theme by default and keeps a chosen cast when the theme changes', () => {
    const { store, theme, api } = setup();
    theme.choose('wizarding');
    expect(store.active()).toBe('wizarding');

    store.choose('pocket');
    theme.choose('regency');

    expect(store.active()).toBe('pocket');
    expect(api.changes).toContainEqual({ cast: 'pocket' });
  });
});
