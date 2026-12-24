import { TestBed } from '@angular/core/testing';
import { cachedPreferences, preferencesFixture } from '@shared/testing/preferences.testing';
import { resolveTheme, type ThemeChoice } from '../domain/theme-preferences';
import { COLOR_SCHEME_QUERY, ThemeStore } from './theme.store';

function fakeQuery(matches: boolean): MediaQueryList {
  return {
    matches,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as MediaQueryList;
}

function setup(options: { saved?: ThemeChoice; dark?: boolean } = {}) {
  const preferences = preferencesFixture(options.saved ? { theme: options.saved } : {});
  TestBed.configureTestingModule({
    providers: [
      ...preferences.providers,
      { provide: COLOR_SCHEME_QUERY, useValue: fakeQuery(options.dark ?? false) },
    ],
  });
  return { store: TestBed.inject(ThemeStore), ...preferences };
}

describe('resolveTheme', () => {
  it('follows the device in auto: Light by day, Navy at night', () => {
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('auto', true)).toBe('navy');
    expect(resolveTheme('contrast', true)).toBe('contrast');
  });
});

describe('ThemeStore', () => {
  it('starts from the saved theme, auto when there is none', () => {
    expect(setup().store.choice()).toBe('auto');
    TestBed.resetTestingModule();
    expect(setup({ saved: 'light' }).store.active()).toBe('light');
  });

  it('saves a choice to the account and keeps it on the device for the next first paint', () => {
    const { store, storage, api } = setup();
    store.choose('contrast');
    expect(store.choice()).toBe('contrast');
    expect(api.changes).toEqual([{ theme: 'contrast' }]);
    expect(cachedPreferences(storage).theme).toBe('contrast');
  });
});
