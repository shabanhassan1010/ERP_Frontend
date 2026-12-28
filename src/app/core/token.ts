import { UserRole } from './models/auth.model';

// Reads the roles that the server wrote inside the access token. Only to draw the screen:
// the server checks the token itself on every request.
export function readToken(token: string): { sub: string; role: UserRole[] } {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const { sub, role } = JSON.parse(atob(payload));

  // Some token libraries write one role as plain text and many roles as a list. Always give a list.
  return { sub, role: [role ?? []].flat() };
}
