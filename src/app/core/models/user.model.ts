import { UserRole } from './auth.model';

// One login. The password is never in an answer of the server.
export interface User {
  id: string;
  userName: string;
  email: string | null;
  roles: UserRole[];
  status: 'Active' | 'Locked' | 'Disabled'; // Locked = 5 wrong passwords, opens by itself after 5 minutes
  mustChangePassword: boolean; // true = has not chosen a password of their own yet
  employeeId: number | null; // null = a login without an employee record. The other two are null too
  employeeCode: string | null;
  employeeName: string | null;
}

// The role is not here: this endpoint always creates an HrAdmin.
export interface CreateHrAdminRequest {
  userName: string;
  email: string | null;
  password: string; // for the first sign-in only
}

// The role is always Employee.
export interface CreateUserRequest extends CreateHrAdminRequest {
  employeeId: number;
}
