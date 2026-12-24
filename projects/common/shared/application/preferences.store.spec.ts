import { TestBed } from '@angular/core/testing';
import { NO_PREFERENCES } from '@shared/domain/person-preferences';
import { cachedPreferences, preferencesFixture } from '@shared/testing/preferences.testing';
import { PreferencesStore } from './preferences.store';

function setup(cached = {}) {
  const fixture = preferencesFixture(cached);
  TestBed.configureTestingModule({ providers: fixture.providers });
  return { store: TestBed.inject(PreferencesStore), ...fixture };
}

describe('PreferencesStore', () => {
  it('starts from this device, then takes what the account keeps', async () => {
    const { store, api, storage } = setup({ theme: 'navy' });
    api.saved = { ...NO_PREFERENCES, theme: 'forest', centerStyle: 'atlas' };
    expect(store.preferences().theme).toBe('navy');

    await store.load();

    expect(store.preferences()).toEqual(api.saved);
    expect(cachedPreferences(storage)).toEqual(api.saved);
  });

  it('keeps the device copy when the account cannot be read', async () => {
    const { store, api } = setup({ theme: 'navy' });
    api.failing = true;

    await store.load();

    expect(store.preferences().theme).toBe('navy');
    expect(store.error()).toContain("Couldn't load your preferences");
  });

  it('saves only the fields that change', () => {
    const { store, api } = setup({ theme: 'navy' });

    store.change({ theme: 'navy', centerStyle: 'atlas' });
    store.change({ centerStyle: 'atlas' });

    expect(api.changes).toEqual([{ centerStyle: 'atlas' }]);
    expect(store.preferences().centerStyle).toBe('atlas');
  });

  it('applies a change here even when the account cannot save it', async () => {
    const { store, api } = setup();
    api.failing = true;

    store.change({ centerStyle: 'atlas' });
    await Promise.resolve();
    await Promise.resolve();

    expect(store.preferences().centerStyle).toBe('atlas');
    expect(store.error()).toContain("Couldn't save your preferences");
  });
});
