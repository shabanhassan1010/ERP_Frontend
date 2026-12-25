// Tickets, tasks and projects are three kinds of the same thing: a work item.
// These shapes follow ErpSystem.Domain (WorkItem, Ticket, WorkTask, Project).

// ---------- Fixed numbers: the same values as the backend enums ----------

export enum ItemKind {
  Ticket = 1,
  Task = 2,
  Project = 3,
}

// Departments name their statuses freely ("Received", "Under review"...). Each status
// belongs to one of these seven categories, and the code looks only at the category.
export enum StatusCategory {
  New = 1,
  Open = 2,
  InProgress = 3,
  OnHold = 4,
  Resolved = 5,
  Closed = 6,
  Cancelled = 7,
}

export enum PriorityLevel {
  Critical = 1,
  High = 2,
  Normal = 3,
  Low = 4,
}

export enum CommentVisibility {
  Public = 1,
  Internal = 2, // the requester can't see it
}

export function isFinished(category: StatusCategory): boolean {
  return category === StatusCategory.Closed || category === StatusCategory.Cancelled;
}

// Name, address and paper colour of each kind, so pages don't repeat this mapping.
export const KIND_INFO: Record<ItemKind, { label: string; listLabel: string; path: string; cssClass: string }> = {
  [ItemKind.Ticket]:  { label: 'Ticket',  listLabel: 'Tickets',  path: '/work/tickets',  cssClass: 'kind-ticket' },
  [ItemKind.Task]:    { label: 'Task',    listLabel: 'Tasks',    path: '/work/tasks',    cssClass: 'kind-task' },
  [ItemKind.Project]: { label: 'Project', listLabel: 'Projects', path: '/work/projects', cssClass: 'kind-project' },
};

// ---------- Lists ----------

// What every row shows, whatever its kind.
export interface WorkItemRow {
  id: number;
  kind: ItemKind;
  referenceNo: string;            // IT-T-2026-000123
  title: string;
  workDomainId: number;
  workDomainName: string;
  statusName: string;
  statusCategory: StatusCategory;
  priorityName: string;
  priorityLevel: PriorityLevel;
  isConfidential: boolean;
  teamName: string | null;        // null = not sent to a team yet
  assigneeName: string | null;    // null = waiting in the team's queue
  dueAt: string | null;           // ticket: SLA time. task: due date. project: planned end
  progressPercent: number | null; // projects only
}

export interface MyWork {
  assigned: WorkItemRow[];
  queue: WorkItemRow[];
  requested: WorkItemRow[];
}

// ---------- One item ----------

export interface WorkItemDetails extends WorkItemRow {
  description: string | null;
  createdAt: string;
  createdByName: string;
  rowVersion: string;             // sent back with every change → 409 if someone saved first
  canClaim: boolean;
  canCommentInternally: boolean;  // true for the department's staff
  moves: Move[];                  // only the moves THIS user may do now. The API decides, not the screen
  comments: WorkItemComment[];
  history: HistoryEntry[];

  // Exactly one of these is filled, depending on kind.
  ticket: TicketFacts | null;
  task: TaskFacts | null;
  project: ProjectFacts | null;
}

export interface TicketFacts {
  typeName: string;
  categoryName: string;
  requesterName: string;
  requesterDepartmentName: string;
  requesterCompanyName: string;
  firstRespondedAt: string | null;
  tasks: WorkItemRow[];
}

export interface TaskFacts {
  parent: WorkItemLinkRow | null; // the ticket or project it belongs to
  isMandatory: boolean;
  startDate: string | null;
  estimatedHours: number | null;
}

export interface ProjectFacts {
  typeName: string;
  managerName: string;
  ownerDepartmentName: string;
  plannedStart: string;
  plannedEnd: string;
  tasks: WorkItemRow[];
}

export interface WorkItemLinkRow {
  id: number;
  kind: ItemKind;
  referenceNo: string;
  title: string;
}

// One allowed step to another status (table WORKFLOW_TRANSITION).
export interface Move {
  transitionId: number;
  name: string;                   // the text of the button, set by the department
  toCategory: StatusCategory;
  requiresReason: boolean;
  reasons: { id: number; name: string; requiresText: boolean }[];
}

export interface WorkItemComment {
  id: number;
  authorName: string;
  body: string;
  visibility: CommentVisibility;
  createdAt: string;
}

export interface HistoryEntry {
  id: number;
  text: string;
  actorName: string | null;       // null = the system
  occurredAt: string;
}

// ---------- Requests ----------

export interface CreateTicketRequest {
  workDomainId: number;
  ticketTypeId: number;
  categoryId: number;
  priorityId: number;
  title: string;
  description: string | null;
}

export interface MoveRequest {
  transitionId: number;
  reasonItemId: number | null;
  reason: string | null;
  rowVersion: string;
}

export interface AddCommentRequest {
  body: string;
  visibility: CommentVisibility;
}

// ---------- Filters ----------

export type TicketView = 'all' | 'assigned' | 'queue' | 'requested';

// Filter values are strings because that is what <select> gives back. '' = no filter.
export interface TicketFilters {
  pageNumber: number;
  pageSize: number;
  view: TicketView;
  search: string;
  workDomainId: string;
  priorityLevel: string;
  state: string;                  // 'open' | 'closed' | ''
}

export const DEFAULT_TICKET_FILTERS: TicketFilters = {
  pageNumber: 1,
  pageSize: 10,
  view: 'all',
  search: '',
  workDomainId: '',
  priorityLevel: '',
  state: 'open',
};
