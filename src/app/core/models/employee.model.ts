import { PositionLevel } from './job-title.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from './paged-result.model';

export interface Employee {
  employeeId: number;
  employeeCode: string; // made by the server, such as HO-IT-001. Never sent
  nameEn: string;
  nameAr: string | null;
  email: string | null;
  hireDate: string | null; // '2026-12-29', no time
  companyId: number;
  companyName: string;
  departmentId: number;
  departmentName: string;
  jobTitleId: number;
  jobTitleName: string;
  positionLevel: PositionLevel; // comes from the job title
  managerEmployeeId: number | null; // null only for the owner
  managerName: string | null;
  hasLogin: boolean;
  isActive: boolean;
}

// Somebody that a person with a given job title and department can report to.
export interface PossibleManager {
  employeeId: number;
  employeeCode: string;
  nameEn: string;
  positionLevel: PositionLevel;
}

// No companyId: the department already belongs to one company.
export interface CreateEmployeeRequest {
  departmentId: number;
  jobTitleId: number;
  nameEn: string;
  nameAr: string | null;
  email: string | null;
  hireDate: string | null;
  managerEmployeeId: number | null;
}

// No departmentId: an edit does not move a person to another department.
export type UpdateEmployeeRequest = Omit<CreateEmployeeRequest, 'departmentId'>;

export interface EmployeeName {
  employeeId: number;
  employeeCode: string;
  nameEn: string;
}

export interface CreatedEmployee {
  employee: Employee;
  // The people who report to the new employee from now on. Empty most of the time.
  movedEmployees: EmployeeName[];
}

// What will happen when an employee gets a job title in another position. Nothing is saved yet.
export interface PositionChange {
  newPositionLevel: PositionLevel;
  possibleManagers: PossibleManager[]; // who the person can report to. Never empty
  reports: (EmployeeName & { possibleManagers: PossibleManager[] })[]; // the people under them today
  waitingEmployees: EmployeeName[]; // they move to this person by themselves
}

export interface ChangePositionRequest {
  jobTitleId: number;
  managerEmployeeId: number;
  reports: { employeeId: number; managerEmployeeId: number }[];
}

export interface ChangedPosition {
  employee: Employee;
  movedEmployees: EmployeeName[]; // everybody else who has another manager now
}

export interface EmployeeFilters extends ListFilters {
  companyId: string;
  departmentId: string;
  hasLogin: '' | 'true' | 'false'; // 'false' = still needs a login
}

export const DEFAULT_EMPLOYEE_FILTERS: EmployeeFilters = {
  ...DEFAULT_LIST_FILTERS,
  companyId: '',
  departmentId: '',
  hasLogin: '',
};
