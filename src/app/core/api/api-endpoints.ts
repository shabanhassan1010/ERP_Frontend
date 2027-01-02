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
    access:  `${base}/me/access`,
    profile: `${base}/me/profile`,
    notifications:         `${base}/me/notifications`,
    unreadNotifications:   `${base}/me/notifications/unread-count`,
    readNotification:      (id: number) => `${base}/me/notifications/${id}/read`,
    readAllNotifications:  `${base}/me/notifications/read-all`,
  },
  dashboard: {
    mine:       `${base}/dashboard`,
    department: (id: number) => `${base}/dashboard/departments/${id}`,
  },
  users: {
    all:      `${base}/users`,
    hrAdmin:  `${base}/users/hr-admin`,
    employee: (id: string) => `${base}/users/${id}/employee`,
    roles:    (id: string) => `${base}/users/${id}/roles`,
    resetPassword: (id: string) => `${base}/users/${id}/reset-password`,
    enable:   (id: string) => `${base}/users/${id}/enable`,
    disable:  (id: string) => `${base}/users/${id}/disable`,
  },
  companies: {
    all:        `${base}/companies`,
    one:        (id: number) => `${base}/companies/${id}`,
    activate:   (id: number) => `${base}/companies/${id}/activate`,
    deactivate: (id: number) => `${base}/companies/${id}/deactivate`,
  },
  branches: {
    all:        `${base}/branches`,
    one:        (id: number) => `${base}/branches/${id}`,
    activate:   (id: number) => `${base}/branches/${id}/activate`,
    deactivate: (id: number) => `${base}/branches/${id}/deactivate`,
  },
  departments: {
    all:        `${base}/departments`,
    one:        (id: number) => `${base}/departments/${id}`,
    activate:   (id: number) => `${base}/departments/${id}/activate`,
    deactivate: (id: number) => `${base}/departments/${id}/deactivate`,
  },
  jobTitles: {
    all:        `${base}/job-titles`,
    one:        (id: number) => `${base}/job-titles/${id}`,
    activate:   (id: number) => `${base}/job-titles/${id}/activate`,
    deactivate: (id: number) => `${base}/job-titles/${id}/deactivate`,
  },
  employees: {
    all:              `${base}/employees`,
    one:              (id: number) => `${base}/employees/${id}`,
    possibleManagers: `${base}/employees/possible-managers`,
    positionChange:   (id: number) => `${base}/employees/${id}/position-change`,
    position:         (id: number) => `${base}/employees/${id}/position`,
    transfer:         (id: number) => `${base}/employees/${id}/transfer`,
    leaving:          (id: number) => `${base}/employees/${id}/leaving`,
    deactivate:       (id: number) => `${base}/employees/${id}/deactivate`,
    returning:        (id: number) => `${base}/employees/${id}/returning`,
    activate:         (id: number) => `${base}/employees/${id}/activate`,
  },
  teams: {
    all:             `${base}/teams`,
    one:             (id: number) => `${base}/teams/${id}`,
    possibleMembers: (id: number) => `${base}/teams/${id}/possible-members`,
    members:         (id: number) => `${base}/teams/${id}/members`,
    keyPerson:       (id: number) => `${base}/teams/${id}/key-person`,
    removeMember:    (id: number, employeeId: number) => `${base}/teams/${id}/members/${employeeId}/remove`,
    activate:        (id: number) => `${base}/teams/${id}/activate`,
    deactivate:      (id: number) => `${base}/teams/${id}/deactivate`,
  },
  workDomains: {
    all:           `${base}/work-domains`,
    one:           (id: number) => `${base}/work-domains/${id}`,
    possibleStaff: (id: number) => `${base}/work-domains/${id}/possible-staff`,
    staff:         (id: number) => `${base}/work-domains/${id}/staff`,
    endStaff:      (id: number, staffId: number) => `${base}/work-domains/${id}/staff/${staffId}/end`,
  },
};
