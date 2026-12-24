import { TestBed } from '@angular/core/testing';
import { preferencesFixture } from '@shared/testing/preferences.testing';
import { CenterStyleStore } from './center-style.store';

function setup(stored: string | null = null) {
  const preferences = preferencesFixture({ centerStyle: stored });
  TestBed.configureTestingModule({ providers: preferences.providers });
  return { store: TestBed.inject(CenterStyleStore), ...preferences };
}

describe('CenterStyleStore', () => {
  it('starts on the sky, then saves a chosen style', () => {
    const { store, api } = setup();
    expect(store.style()).toBe('sky');

    store.choose('ferrofluid');

    expect(store.style()).toBe('ferrofluid');
    expect(api.changes).toEqual([{ centerStyle: 'ferrofluid' }]);
  });

  it('ignores a saved value it does not know', () => {
    const { store } = setup('hologram');

    expect(store.style()).toBe('sky');
  });
});
