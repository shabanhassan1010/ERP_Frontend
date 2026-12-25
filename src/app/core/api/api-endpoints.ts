import { environment } from '../../../environments/environment';

const base = `${environment.apiUrl}/v1`;

// The ONE place that builds URLs. When a backend route changes, change it here only.
export const API = {
  auth: {
    login:   `${base}/auth/login`,
    refresh: `${base}/auth/refresh`,
    logout:  `${base}/auth/logout`,
    me:      `${base}/auth/me`,
  },

  // ---------- Work management ----------

  // Things that tickets, tasks and projects share (table WORK_ITEM).
  workItems: {
    mine:                     `${base}/work-items/mine`,
    byId:     (id: number) => `${base}/work-items/${id}`,
    moves:    (id: number) => `${base}/work-items/${id}/moves`,
    claim:    (id: number) => `${base}/work-items/${id}/claim`,
    comments: (id: number) => `${base}/work-items/${id}/comments`,
  },
  tickets:  `${base}/tickets`,
  tasks:    `${base}/tasks`,
  projects: `${base}/projects`,

  // The departments that offer services, with their own statuses, categories and priorities.
  workDomains: `${base}/work-domains`,
};
