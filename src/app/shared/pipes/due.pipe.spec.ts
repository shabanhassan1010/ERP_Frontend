import { DuePipe, isLate } from './due.pipe';

describe('DuePipe', () => {
  const pipe = new DuePipe();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 10, 0));
  });
  afterEach(() => vi.useRealTimers());

  const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

  it('says how much time is left', () => {
    expect(pipe.transform(inHours(3))).toBe('Due in 3 hours');
    expect(pipe.transform(inHours(25))).toBe('Due in 1 day');
  });

  it('says how late it is', () => {
    expect(pipe.transform(inHours(-49))).toBe('Overdue by 2 days');
  });

  it('counts a date without a time until the end of that day', () => {
    expect(pipe.transform('2026-12-25')).toBe('Due today');
    expect(isLate('2026-12-25')).toBe(false);
    expect(isLate('2026-12-24')).toBe(true);
  });

  it('handles a missing date', () => {
    expect(pipe.transform(null)).toBe('No due date');
    expect(isLate(null)).toBe(false);
  });
});
