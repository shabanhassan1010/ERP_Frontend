// The three sign-in roles that ErpSystem seeds in AspNetRoles.
// Manager, supervisor and Key Person are not here: they come from HR and the teams, not from the login.
export type UserRole = 'SystemAdmin' | 'HrAdmin' | 'Employee';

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
