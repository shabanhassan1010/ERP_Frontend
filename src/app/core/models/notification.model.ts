// One message in the bell. Not called Notification: the browser already has a class with that name.
export interface UserNotification {
  id: number;
  // NEW_EMPLOYEE, NEEDS_LOGIN, WELCOME, POSITION_CHANGED, NEW_REPORT, MANAGER_CHANGED,
  // TRANSFERRED, COMPANY_OWNER or LOGIN_STILL_DISABLED today.
  // Teams: TEAM_MEMBER_ADDED, TEAM_MEMBER_REMOVED, TEAM_DEACTIVATED, KEY_PERSON_CHANGED or KEY_PERSON_MISSING.
  // Work domains: DOMAIN_ROLE, DOMAIN_ROLE_ENDED or SETUP_ADMIN_MISSING.
  // A later one still shows its title and body.
  type: string;
  title: string;
  body: string | null;
  pageKey: string | null; // the page that a click opens. null = a click only marks it as read
  recordId: number | null; // the record on that page. NEEDS_LOGIN and LOGIN_STILL_DISABLED: the employee. The page teams: the team. The page work-domains: the work domain
  createdAt: string; // UTC with a Z, so the date pipe shows the local time
  readAt: string | null; // null = not read
}
