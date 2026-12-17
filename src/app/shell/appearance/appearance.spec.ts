import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SpriteSheets } from '@features/agent/infrastructure/sprites/sprite-sheets';
import { preferencesFixture } from '@shared/testing/preferences.testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { CenterStyleStore } from '../application/center-style.store';
import { Appearance } from './appearance';

describe('Appearance', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function render() {
    const preferences = preferencesFixture();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideSignedIn(),
        ...preferences.providers,
        { provide: SpriteSheets, useValue: { load: async () => null } },
      ],
    });
    const fixture = TestBed.createComponent(Appearance);
    fixture.detectChanges();
    return { fixture, api: preferences.api };
  }

  function centerStyles(element: HTMLElement): HTMLButtonElement[] {
    return [
      ...element.querySelectorAll<HTMLButtonElement>('[aria-label="Center styles"] [role="radio"]'),
    ];
  }

  it('offers every Center style, with the sky chosen at first', () => {
    const { fixture } = render();
    const options = centerStyles(fixture.nativeElement);

    expect(options.map((option) => option.querySelector('strong')?.textContent)).toEqual([
      'Sky',
      'Ferrofluid',
      'Atlas',
      'Starmap',
      'Contour',
    ]);
    expect(options.map((option) => option.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
  });

  it('saves the Center style picked', () => {
    const { fixture, api } = render();

    centerStyles(fixture.nativeElement)[2].click();
    fixture.detectChanges();

    expect(TestBed.inject(CenterStyleStore).style()).toBe('atlas');
    expect(centerStyles(fixture.nativeElement)[2].getAttribute('aria-checked')).toBe('true');
    expect(api.changes).toEqual([{ centerStyle: 'atlas' }]);
  });
});
