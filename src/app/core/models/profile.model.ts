import { PositionLevel } from './job-title.model';

// The answer of GET /me/profile: about the person who is signed in, and nobody else.
export interface MyProfile {
  // Not a login role: it never decides which pages somebody can open. null = a login without an employee.
  positionLevel: PositionLevel | null;
}
