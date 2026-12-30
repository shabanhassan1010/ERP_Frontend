import { Employee, EmployeeName, PossibleManager, ReportChoice, ReportToMove } from './employee.model';

export interface Company {
  companyId: number;
  code: string; // the server saves it in capital letters
  nameEn: string;
  nameAr: string | null;
  parentCompanyId: number | null; // null = the top company
  parentCompanyName: string | null;
  isActive: boolean;
}

// The same body for a new company and for an edit. A field that is left out is saved as empty.
export interface SaveCompanyRequest {
  code: string;
  nameEn: string;
  nameAr: string | null;
  parentCompanyId: number | null;
}

// What will happen when an employee becomes the owner. Nothing is saved yet.
export interface OwnerChange {
  oldOwner: PossibleManager; // leaves the company
  newOwner: PossibleManager; // with the code and the position of today
  jobTitleName: string; // the new owner takes the job title and the department of the old one
  departmentName: string;
  getsNewCode: boolean; // true = that is another department
  reports: ReportToMove[]; // the people under the new owner today
  movedEmployees: EmployeeName[]; // the people under the old owner. They move to the new one by themselves
}

export interface ChangeOwnerRequest {
  employeeId: number; // an active employee of the same company
  changedOn: string; // '2026-12-31': today or before. The last working day of the old owner
  reports: ReportChoice[];
}

export interface ChangedOwner {
  newOwner: Employee;
  oldOwner: Employee;
  movedEmployees: EmployeeName[]; // everybody else who has another manager now
}
