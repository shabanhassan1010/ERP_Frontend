import { PositionLevel } from './job-title.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from './paged-result.model';

export interface Employee {
  employeeId: number;
  employeeCode: string; // made by the server, such as HO-IT-001. Never sent. Only a transfer changes it
  oldCodes: string[]; // from before each transfer, the newest first. The search finds these too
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
  leftOn: string | null; // the last working day. null = works here now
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

// No departmentId: an edit does not move a person to another department. That is a transfer.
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

// Somebody who needs a manager, because the person above them changes position or leaves.
export interface ReportToMove extends EmployeeName {
  possibleManagers: PossibleManager[];
}

export interface ReportChoice {
  employeeId: number;
  managerEmployeeId: number;
}

// What will happen when an employee gets a job title in another position, or moves to another department.
// Nothing is saved yet.
export interface PositionChange {
  newPositionLevel: PositionLevel;
  possibleManagers: PossibleManager[]; // who the person can report to. Never empty
  reports: ReportToMove[]; // the people under them today
  waitingEmployees: EmployeeName[]; // they move to this person by themselves
}

export interface ChangePositionRequest {
  jobTitleId: number;
  managerEmployeeId: number;
  reports: ReportChoice[];
}

export interface ChangedPosition {
  employee: Employee;
  movedEmployees: EmployeeName[]; // everybody else who has another manager now
}

export interface TransferEmployeeRequest extends ChangePositionRequest {
  departmentId: number; // also of another company
  transferredOn: string; // '2026-12-29': today or before
}

// What will happen when an employee leaves the company. Nothing is saved yet.
export interface Leaving {
  reports: ReportToMove[];
}

export interface DeactivateEmployeeRequest {
  leftOn: string; // the last working day: today or before
  reports: ReportChoice[];
}

// What will happen when an employee comes back. Nothing is saved yet.
export interface Returning {
  leftOn: string | null;
  positionLevel: PositionLevel;
  possibleManagers: PossibleManager[];
  waitingEmployees: EmployeeName[]; // they move to this person by themselves
}

export interface ActivateEmployeeRequest {
  returnedOn: string; // from the last working day to today
  managerEmployeeId: number;
}

// The answer of leaving, coming back and a transfer.
export interface EmployeeStatus {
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
  isActive: 'true', // the people who work here now. HR looks for somebody who left with the status filter
  companyId: '',
  departmentId: '',
  hasLogin: '',
};
