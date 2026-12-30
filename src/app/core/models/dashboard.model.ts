import { EmployeeName } from './employee.model';
import { PositionLevel } from './job-title.model';

// The answer of GET /dashboard. The server sends each person only their own parts, and null for the others.
export interface Dashboard {
  from: string; // '2026-12-01', the first day of this month
  to: string; // today, by the clock of the server
  logins: LoginNumbers | null; // the system admin
  companies: CompanyNumbers[] | null; // HR: every company
  myCompanies: CompanyNumbers[] | null; // an owner: their own company first, then the ones under it
  myDepartment: DepartmentPeople | null; // the manager of a department
  myTeam: People | null; // a supervisor
}

export interface LoginNumbers {
  active: number;
  locked: number;
  disabled: number;
  firstPasswordNotChanged: number;
  employeesWithoutLogin: number;
}

interface PeopleNumbers {
  employees: number;
  joined: number;
  left: number;
  withoutHireDate: number; // "joined" is counted from the hire date, so these can be missing in it
}

export interface CompanyNumbers extends PeopleNumbers {
  companyId: number;
  companyName: string;
  departmentsWithoutManager: number;
  departments: DepartmentNumbers[];
}

export interface DepartmentNumbers extends PeopleNumbers {
  departmentId: number;
  departmentName: string;
  managerName: string | null; // the owner's name in the department where the owner sits. null = nobody
  supervisors: number;
  movedIn: number; // from another department, this month
  movedOut: number;
}

export interface People {
  people: TeamMember[]; // who works here now
  joined: PersonChange[]; // this month, the newest first
  left: PersonChange[];
  movedIn?: PersonChange[]; // from another department, this month. Only in a department, not in a team
  movedOut?: PersonChange[];
}

export interface TeamMember extends EmployeeName {
  jobTitleName: string;
  positionLevel: PositionLevel;
  managerEmployeeId: number | null;
  managerName: string | null;
}

// One person can be in a list twice.
export interface PersonChange extends EmployeeName {
  date: string; // '2026-12-29', no time
}

// Also the answer of GET /dashboard/departments/{id}.
export interface DepartmentPeople extends People {
  departmentId: number;
  departmentName: string;
  companyName: string;
}
