import { PositionLevel } from './job-title.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from './paged-result.model';

// One row of the list of teams.
export interface Team {
  teamId: number;
  nameEn: string;
  nameAr: string | null;
  description: string | null;
  companyId: number;
  companyName: string;
  departmentId: number;
  departmentName: string;
  isActive: boolean;
  deactivatedAt: string | null; // not active: null = a new team, a date = a closed one
  keyPersonEmployeeId: number | null; // null = nobody. An active team loses its Key Person when they leave the department
  keyPersonName: string | null;
  memberCount: number; // with the Key Person
  canEdit: boolean; // the manager and the supervisors of the department. HR only looks
}

export interface TeamMember {
  employeeId: number;
  employeeCode: string;
  nameEn: string;
  jobTitleName: string;
  isKeyPerson: boolean;
}

export interface TeamDetails extends Team {
  rowVersion: string; // new after every save of the names or the description. An edit sends it back as it came
  deactivatedByName: string | null;
  deactivationReason: string | null; // only for those who can edit the team, so HR gets null
  members: TeamMember[]; // the Key Person first
}

// Somebody of the department who can still be added.
export interface PossibleMember {
  employeeId: number;
  employeeCode: string;
  nameEn: string;
  jobTitleName: string;
  positionLevel: PositionLevel;
}

// For a new team and for an edit. No departmentId: a team belongs to the department of the person who makes it, and stays there.
export interface TeamRequest {
  nameEn: string;
  nameAr: string | null;
  description: string | null;
}

// The version says which team the person saw: 409 when somebody else has saved it since then.
export interface UpdateTeamRequest extends TeamRequest {
  rowVersion: string;
}

export interface TeamFilters extends ListFilters {
  departmentId: string; // for HR. Others only get their own department
}

export const DEFAULT_TEAM_FILTERS: TeamFilters = { ...DEFAULT_LIST_FILTERS, departmentId: '' };
