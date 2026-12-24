import { briefing, dateLine, displayName, greeting } from './briefing';

describe('the Today briefing', () => {
  it('names the day, and greets a person by the first part of their username', () => {
    const evening = new Date(2026, 10, 15, 19, 0);
    expect(dateLine(evening)).toBe('Sunday 15 November');
    expect(greeting(evening, displayName('dora'))).toBe('Good evening, Dora.');
    expect(displayName('jean.dupont')).toBe('Jean');
  });

  it('points to the apps open to the person, then to the Platform page', () => {
    expect(briefing(0)).toBe('Every homelab UI is on the Platform page.');
    expect(briefing(1)).toBe(
      'Your app is one click away, and every homelab UI is on the Platform page.',
    );
    expect(briefing(3)).toBe(
      'Your 3 apps are one click away, and every homelab UI is on the Platform page.',
    );
  });
});
