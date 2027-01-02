// A department that offers a service, such as IT. The backend calls it a "work domain". One row for each department.
export interface WorkDomain {
  workDomainId: number;
  code: string; // the start of every ticket number, such as IT-T-2027-000001. Never changes
  nameEn: string;
  nameAr: string | null;
  departmentId: number;
  departmentName: string;
  companyId: number;
  companyName: string;
  isActive: boolean; // false = closed: nobody can send it work. Every new one is closed
  ticketsEnabled: boolean;
  tasksEnabled: boolean;
  projectsEnabled: boolean;
  evaluationEnabled: boolean; // the rating of the requester closes the ticket
  allowSelfClaim: boolean; // a member may take a ticket from the queue of the team
  requireReassignReason: boolean; // a reason is needed to give a ticket to somebody else
}

// The switches, in the order of the screen. At least one of the offers must be on.
export const OFFERS = ['ticketsEnabled', 'tasksEnabled', 'projectsEnabled'] as const;
export const WORK_RULES = ['evaluationEnabled', 'allowSelfClaim', 'requireReassignReason'] as const;

// Admin is the setup admin. The screen never says only "Admin": that is a login role.
export type WorkDomainRole = 'Admin' | 'Triage' | 'Viewer';
export const WORK_DOMAIN_ROLES: WorkDomainRole[] = ['Admin', 'Triage', 'Viewer'];

// One role of one person. Somebody with two roles is there twice.
export interface WorkDomainStaff {
  workDomainStaffId: number;
  employeeId: number;
  employeeCode: string;
  nameEn: string;
  jobTitleName: string;
  role: WorkDomainRole;
}

// What the department needs before it can open.
export interface ChecklistItem {
  key: string; // PEOPLE, SETUP_ADMIN, STATUSES, PRIORITIES, and CATEGORIES only with tickets on
  text: string;
  isDone: boolean;
}

export interface WorkDomainDetails extends WorkDomain {
  staff: WorkDomainStaff[]; // only the roles of today
  checklist: ChecklistItem[];
  canEdit: boolean; // the names and the switches: the system admin
  canEditStaff: boolean; // the people: the system admin and the manager of the department
}

// An active employee of the department.
export interface PossibleStaff {
  employeeId: number;
  employeeCode: string;
  nameEn: string;
  jobTitleName: string;
}

// No code and no department: they never change.
export type UpdateWorkDomainRequest = Pick<
  WorkDomain,
  'nameEn' | 'nameAr' | (typeof OFFERS)[number] | (typeof WORK_RULES)[number]
>;

export interface CreateWorkDomainRequest extends UpdateWorkDomainRequest {
  departmentId: number;
  code: string;
}
