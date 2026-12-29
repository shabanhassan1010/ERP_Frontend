import { DEFAULT_LIST_FILTERS, ListFilters } from './paged-result.model';

export interface Department {
  departmentId: number;
  companyId: number;
  companyName: string;
  branchId: number | null; // null = not tied to a branch
  branchName: string | null;
  code: string; // the server saves it in capital letters
  nameEn: string;
  nameAr: string | null;
  isActive: boolean;
}

export interface CreateDepartmentRequest {
  companyId: number;
  code: string;
  nameEn: string;
  nameAr: string | null;
  branchId: number | null;
}

// No companyId: a department never moves to another company.
export type UpdateDepartmentRequest = Omit<CreateDepartmentRequest, 'companyId'>;

export interface DepartmentFilters extends ListFilters {
  companyId: string;
  branchId: string;
}

export const DEFAULT_DEPARTMENT_FILTERS: DepartmentFilters = {
  ...DEFAULT_LIST_FILTERS,
  companyId: '',
  branchId: '',
};
