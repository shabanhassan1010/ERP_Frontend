// The three sign-in roles that ErpSystem seeds in AspNetRoles.
// Roles inside a department (agent, triage, key person...) are not here: the API uses them
// to decide which items and which moves it sends.
export type UserRole = 'SystemAdmin' | 'HrAdmin' | 'Employee';

export interface CurrentUser {
  userId: string;            // AspNetUsers id (Guid)
  userName: string;
  roles: UserRole[];
  employeeId: number | null; // null = a login without an employee, e.g. a technical admin
  name: string;
  email: string | null;
  jobTitle: string | null;
  departmentName: string | null;
  companyName: string | null;
}

export interface LoginRequest {
  userName: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
  user: CurrentUser;
}
