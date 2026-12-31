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
  isActive: boolean; // a new team is not active until somebody activates it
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

// No departmentId: the team belongs to the department of the person who makes it.
export interface CreateTeamRequest {
  nameEn: string;
  nameAr: string | null;
  description: string | null;
}

export interface TeamFilters extends ListFilters {
  departmentId: string; // for HR. Others only get their own department
}

export const DEFAULT_TEAM_FILTERS: TeamFilters = { ...DEFAULT_LIST_FILTERS, departmentId: '' };
