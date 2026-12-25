import { ItemKind, PriorityLevel, StatusCategory } from './work-item.model';

// A department that offers services: IT, HR, Procurement (table WORK_DOMAIN).
// Each one has its own names for types, categories, priorities and statuses,
// so the screens never hard-code them.
export interface WorkDomain {
  id: number;
  code: string;            // IT, HR, PROC: the start of every reference number
  name: string;
  companyName: string;
  ticketsEnabled: boolean;
  tasksEnabled: boolean;
  projectsEnabled: boolean;
  slaEnabled: boolean;
  isActive: boolean;
  ticketTypes: { id: number; name: string }[];
  categories: WorkCategory[];
  priorities: DomainPriority[];
  statuses: WorkflowStatus[];
}

export interface WorkCategory {
  id: number;
  name: string;
  defaultPriorityId: number | null;
  isConfidential: boolean;
}

export interface DomainPriority {
  id: number;
  name: string;
  level: PriorityLevel;
  isDefault: boolean;
}

export interface WorkflowStatus {
  id: number;
  itemKind: ItemKind;
  category: StatusCategory;
  name: string;
  sortOrder: number;
}
