// The three sign-in roles that ErpSystem seeds in AspNetRoles.
// Manager, supervisor and Key Person are not here: they come from HR and the teams, not from the login.
export type UserRole = 'SystemAdmin' | 'HrAdmin' | 'Employee';

const ROLE_NAMES: Record<UserRole, string> = {
  SystemAdmin: 'System administrator',
  HrAdmin: 'HR administrator',
  Employee: 'Employee',
};

export const roleNames = (roles: UserRole[]): string => roles.map((role) => ROLE_NAMES[role] ?? role).join(', ');

// The fixed page names of the backend (PageKeys.cs). Copy a new one from there, never invent one.
export type PageKey = 'profile' | 'dashboard' | 'tickets' | 'people' | 'users' | 'work-domains';

// The answer of GET /me/access: who is signed in, and which pages they may open.
// `pages` can have a page that has no screen yet. The menu shows only the built ones.
export interface MyAccess {
  userName: string;
  displayName: string; // the employee's name, or the user name when there is no employee
  roles: UserRole[];
  pages: PageKey[];
  homePage: PageKey; // the first page after sign-in: the dashboard, or the profile for a regular employee
}

export interface LoginRequest {
  userNameOrEmail: string;
  password: string;
}

// The answer of login, refresh and change-password. The refresh token is not here:
// it is in an HttpOnly cookie, and only the browser touches it.
export interface LoginResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  mustChangePassword: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
