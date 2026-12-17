import { briefing, dateLine, displayName, greeting } from './briefing';

describe('the Today briefing', () => {
  it('names the day, and greets a person by the first part of their username', () => {
    const evening = new Date(2026, 10, 15, 19, 0);
    expect(dateLine(evening)).toBe('Sunday 15 November');
    expect(greeting(evening, displayName('dora'))).toBe('Good evening, Dora.');
    expect(displayName('jean.dupont')).toBe('Jean');
  });

  it('says what waits, then how many apps answer', () => {
    expect(briefing({ waiting: [{ agent: 'Kitchen' }], apps: { online: 5, total: 6 } })).toEqual([
      'Kitchen has a plan waiting for you.',
      '5 of 6 apps answer.',
    ]);
    expect(briefing({ waiting: [], apps: { online: 6, total: 6 } })).toEqual([
      'All 6 apps answer.',
    ]);
  });

  it('keeps it to what a family member has: no apps sentence without the admin view', () => {
    expect(briefing({ waiting: [{ agent: 'Kitchen' }, { agent: 'Travel' }], apps: null })).toEqual([
      '2 plans are waiting for you.',
    ]);
    expect(briefing({ waiting: [], apps: null })[0]).toContain('Nothing is waiting');
  });
});
