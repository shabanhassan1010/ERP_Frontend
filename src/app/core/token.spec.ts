import { readToken } from './token';

const tokenWith = (payload: object) => `h.${btoa(JSON.stringify(payload))}.s`;

describe('readToken', () => {
  it('reads a list of roles', () => {
    expect(readToken(tokenWith({ sub: '1', role: ['HrAdmin', 'Employee'] })).role).toEqual(['HrAdmin', 'Employee']);
  });

  it('gives a list also for one role, or none', () => {
    expect(readToken(tokenWith({ sub: '1', role: 'Employee' })).role).toEqual(['Employee']);
    expect(readToken(tokenWith({ sub: '1' })).role).toEqual([]);
  });

  it('gives the employee, or null for a login without one', () => {
    expect(readToken(tokenWith({ sub: '1', employeeId: '20' })).employeeId).toBe(20);
    expect(readToken(tokenWith({ sub: '1' })).employeeId).toBeNull();
  });
});
