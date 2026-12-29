import { DEFAULT_LIST_FILTERS, ListFilters } from './paged-result.model';

export interface Branch {
  branchId: number;
  companyId: number;
  companyName: string;
  nameEn: string;
  nameAr: string | null;
  isActive: boolean;
}

export interface CreateBranchRequest {
  companyId: number;
  nameEn: string;
  nameAr: string | null;
}

// No companyId: a branch never moves to another company.
export type UpdateBranchRequest = Omit<CreateBranchRequest, 'companyId'>;

export interface BranchFilters extends ListFilters {
  companyId: string;
}

export const DEFAULT_BRANCH_FILTERS: BranchFilters = { ...DEFAULT_LIST_FILTERS, companyId: '' };
