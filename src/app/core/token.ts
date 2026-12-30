import { UserRole } from './models/auth.model';

// Reads the roles and the employee that the server wrote inside the access token. Only to draw the screen:
// the server checks the token itself on every request.
export function readToken(token: string): { sub: string; role: UserRole[]; employeeId: number | null } {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const { sub, role, employeeId } = JSON.parse(atob(payload));

  // Some token libraries write one role as plain text and many roles as a list. Always give a list.
  return { sub, role: [role ?? []].flat(), employeeId: employeeId ? Number(employeeId) : null };
}
