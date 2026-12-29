import { environment } from '../../../environments/environment';

const base = `${environment.apiUrl}/v1`;

// The ONE place that builds URLs. When a backend route changes, change it here only.
export const API = {
  auth: {
    login:   `${base}/auth/login`,
    refresh: `${base}/auth/refresh`,
    logout:  `${base}/auth/logout`,
    changePassword: `${base}/auth/change-password`,
  },
  me: {
    access: `${base}/me/access`,
  },
};
