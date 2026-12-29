export type PositionLevel = 'Owner' | 'Manager' | 'Supervisor' | 'Employee';

// From the top down: each one reports to the one before it.
export const POSITION_LEVELS: PositionLevel[] = ['Owner', 'Manager', 'Supervisor', 'Employee'];

// No company: all companies share the job titles.
export interface JobTitle {
  jobTitleId: number;
  nameEn: string;
  nameAr: string | null;
  positionLevel: PositionLevel;
  isActive: boolean;
}

export interface SaveJobTitleRequest {
  nameEn: string;
  nameAr: string | null;
  positionLevel: PositionLevel;
}
