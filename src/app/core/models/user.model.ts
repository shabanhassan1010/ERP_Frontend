import { UserRole } from './auth.model';

export interface User {
  id: string;
  userName: string;
  email: string | null;
  roles: UserRole[];
}

// The role is not here: this endpoint always creates an HrAdmin.
export interface CreateHrAdminRequest {
  userName: string;
  email: string | null;
  password: string; // for the first sign-in only
}
