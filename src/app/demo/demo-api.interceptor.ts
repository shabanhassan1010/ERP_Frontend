import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { delay, dematerialize, materialize, Observable, of, throwError } from 'rxjs';
import { API } from '../core/api/api-endpoints';
import { AuthResponse, LoginRequest } from '../core/models/auth.model';
import { DomainPriority, WorkDomain, WorkflowStatus } from '../core/models/work-domain.model';
import {
  AddCommentRequest,
  CommentVisibility,
  CreateTicketRequest,
  isFinished,
  ItemKind,
  Move,
  MoveRequest,
  StatusCategory,
  WorkItemDetails,
  WorkItemRow,
} from '../core/models/work-item.model';
import {
  createDemoItems,
  DEMO_DOMAINS,
  DEMO_PASSWORD,
  DEMO_TEAMS,
  DEMO_USERS,
  DemoItem,
  DemoUser,
  referenceNo,
} from './demo-data';

/*
   Answers the requests of the app while the real API is not ready.

      Component → Service → HttpClient → errorInterceptor → authInterceptor → demoApiInterceptor
                                                                                    ↓
                                                                     sample data in this browser tab

   Services and pages don't know about it. With useDemoApi = false the same requests
   go to ErpSystem.API. This folder can be deleted when the backend is complete.
*/
export const demoApiInterceptor: HttpInterceptorFn = (request) => {
  return answer(request).pipe(
    materialize(), // so delay() also applies to errors
    delay(250),    // like a real server, so the loading states are visible
    dematerialize(),
  );
};

type Answer = Observable<HttpResponse<unknown>>;

function answer(request: HttpRequest<unknown>): Answer {
  const path = `${request.method} ${request.url}`;

  if (path === `POST ${API.auth.login}`) return login(request.body as LoginRequest);
  if (path === `POST ${API.auth.logout}`) return ok(null);

  // The demo token is just the username. Any other token (or a refresh) is refused.
  const token = request.headers.get('Authorization')?.replace('Bearer demo-', '');
  const user = DEMO_USERS.find((u) => u.userName === token);
  if (!user) return fail(401, 'Your session has ended. Sign in again.');

  if (path === `GET ${API.auth.me}`) return ok(user);
  if (path === `GET ${API.workDomains}`) return data(DEMO_DOMAINS);
  if (path === `GET ${API.workItems.mine}`) return data(myWork(user));
  if (path === `GET ${API.tickets}`) return data(ticketPage(user, request));
  if (path === `POST ${API.tickets}`) return createTicket(user, request.body as CreateTicketRequest);
  if (path === `GET ${API.tasks}`) return data(rowsOf(user, ItemKind.Task));
  if (path === `GET ${API.projects}`) return data(rowsOf(user, ItemKind.Project));

  // /work-items/12, /work-items/12/moves ...
  const id = Number(request.url.match(/\/work-items\/(\d+)/)?.[1]);
  const item = items.find((i) => i.id === id && canSee(user, i));
  if (!item) return fail(404, 'This item was not found, or you do not have access to it.');

  if (path === `GET ${API.workItems.byId(id)}`) return data(details(user, item));
  if (path === `POST ${API.workItems.moves(id)}`) return move(user, item, request.body as MoveRequest);
  if (path === `POST ${API.workItems.claim(id)}`) return claim(user, item, request.body as { rowVersion: string });
  if (path === `POST ${API.workItems.comments(id)}`) return comment(user, item, request.body as AddCommentRequest);

  return fail(404, `The demo has no answer for ${path}.`);
}

// ---------- the sample "database": lives in this tab, so a page refresh keeps your changes ----------

const STORE_KEY = 'erp.demoItems';
const items: DemoItem[] = readStore();

function readStore(): DemoItem[] {
  const raw = sessionStorage.getItem(STORE_KEY);
  return raw ? (JSON.parse(raw) as DemoItem[]) : createDemoItems();
}

function saved(user: DemoUser, item: DemoItem): Answer {
  item.version++;
  sessionStorage.setItem(STORE_KEY, JSON.stringify(items));
  return data(details(user, item));
}

function log(user: DemoUser, item: DemoItem, text: string): void {
  // Newest first, like the History list shows it.
  item.history.unshift({ id: Date.now(), text, actorName: user.name, occurredAt: new Date().toISOString() });
}

// ---------- answers ----------

const ok = (body: unknown): Answer => of(new HttpResponse({ status: 200, body }));
const data = (value: unknown): Answer => ok({ success: true, message: '', data: value });
const fail = (status: number, message: string): Answer =>
  throwError(() => new HttpErrorResponse({ status, error: { message } }));

function login(request: LoginRequest): Answer {
  const user = DEMO_USERS.find((u) => u.userName === request.userName.trim().toLowerCase());
  if (!user || request.password !== DEMO_PASSWORD)
    return fail(401, 'The username or password is incorrect. Check both and try again.');

  const expires = new Date(Date.now() + 12 * 3_600_000).toISOString();
  return ok({
    accessToken: `demo-${user.userName}`,
    accessTokenExpiresAtUtc: expires,
    refreshToken: 'demo',
    refreshTokenExpiresAtUtc: expires,
    user,
  } satisfies AuthResponse);
}

function myWork(user: DemoUser) {
  const open = visibleTo(user).filter((i) => !isFinished(statusOf(i).category));
  return {
    assigned: open.filter((i) => i.assigneeName === user.name).map(toRow).sort(byDue),
    queue: open.filter((i) => inQueueOf(user, i)).map(toRow).sort(byDue),
    requested: open.filter((i) => i.requester?.name === user.name).map(toRow).sort(byDue),
  };
}

function ticketPage(user: DemoUser, request: HttpRequest<unknown>) {
  const get = (name: string) => request.params.get(name) ?? '';
  const search = get('search').toLowerCase();
  const view = get('view');
  const page = Number(get('pageNumber'));
  const pageSize = Number(get('pageSize'));

  const found = visibleTo(user)
    .filter((i) => i.kind === ItemKind.Ticket)
    .filter((i) => view !== 'assigned' || i.assigneeName === user.name)
    .filter((i) => view !== 'queue' || inQueueOf(user, i))
    .filter((i) => view !== 'requested' || i.requester?.name === user.name)
    .map(toRow)
    .filter((row) => !search || `${row.referenceNo} ${row.title}`.toLowerCase().includes(search))
    .filter((row) => !get('workDomainId') || row.workDomainId === Number(get('workDomainId')))
    .filter((row) => !get('priorityLevel') || row.priorityLevel === Number(get('priorityLevel')))
    .filter((row) => !get('state') || isFinished(row.statusCategory) === (get('state') === 'closed'))
    .sort(byDue);

  return {
    items: found.slice((page - 1) * pageSize, page * pageSize),
    totalCount: found.length,
    page,
    pageSize,
    totalPages: Math.ceil(found.length / pageSize),
  };
}

function createTicket(user: DemoUser, request: CreateTicketRequest): Answer {
  const domain = domainOf(request.workDomainId);
  const category = domain.categories.find((c) => c.id === request.categoryId)!;
  const id = Math.max(...items.map((i) => i.id)) + 1;
  const now = new Date();

  const ticket: DemoItem = {
    id,
    kind: ItemKind.Ticket,
    domainId: domain.id,
    referenceNo: referenceNo(ItemKind.Ticket, domain.id, 100 + id),
    title: request.title,
    description: request.description,
    statusId: domain.statuses.find((s) => s.itemKind === ItemKind.Ticket)!.id,
    priorityId: request.priorityId,
    isConfidential: category.isConfidential,
    teamName: DEMO_TEAMS[domain.id],
    assigneeName: null,
    dueAt: domain.slaEnabled ? new Date(now.getTime() + 24 * 3_600_000).toISOString() : null,
    createdAt: now.toISOString(),
    createdByName: user.name,
    version: 0,
    comments: [],
    history: [],
    typeName: domain.ticketTypes.find((t) => t.id === request.ticketTypeId)!.name,
    categoryName: category.name,
    requester: { name: user.name, department: user.departmentName ?? '', company: user.companyName ?? '' },
    firstRespondedAt: null,
  };

  items.push(ticket);
  log(user, ticket, 'Created');
  return saved(user, ticket);
}

function move(user: DemoUser, item: DemoItem, request: MoveRequest): Answer {
  if (request.rowVersion !== item.version.toString()) return fail(409, 'This item was changed by someone else.');

  const chosen = movesFor(user, item).find((m) => m.transitionId === request.transitionId);
  if (!chosen) return fail(400, 'This step is not allowed from the current status.');

  // Same rule as TaskItem.IsMandatory in the backend: required tasks finish before their parent.
  const openTasks = childrenOf(item).filter((i) => !isFinished(statusOf(i).category));
  if ((chosen.toCategory === Resolved || chosen.toCategory === Closed) && openTasks.length)
    return fail(400, `Finish the required tasks first. Still open: ${openTasks.map((i) => i.referenceNo).join(', ')}.`);

  item.statusId = request.transitionId; // in the demo a transition has the id of its target status
  const reason = [chosen.reasons.find((r) => r.id === request.reasonItemId)?.name, request.reason]
    .filter(Boolean)
    .join(': ');
  log(user, item, `Status changed to “${statusOf(item).name}”${reason ? `. ${reason}` : ''}`);
  return saved(user, item);
}

function claim(user: DemoUser, item: DemoItem, request: { rowVersion: string }): Answer {
  if (request.rowVersion !== item.version.toString() || !inQueueOf(user, item))
    return fail(409, 'Someone else already took this item.');

  item.assigneeName = user.name;

  // A ticket that nobody held moves from "New" to the department's next step.
  const next = statusesOf(item).find((s) => s.category === StatusCategory.Open);
  if (statusOf(item).category === StatusCategory.New && next) item.statusId = next.id;

  log(user, item, `Assigned to ${user.name}`);
  return saved(user, item);
}

function comment(user: DemoUser, item: DemoItem, request: AddCommentRequest): Answer {
  item.comments.push({
    id: Date.now(),
    authorName: user.name,
    body: request.body,
    visibility: request.visibility,
    createdAt: new Date().toISOString(),
  });
  if (user.staffOf === item.domainId && request.visibility === CommentVisibility.Public)
    item.firstRespondedAt ??= new Date().toISOString();

  return saved(user, item);
}

// ---------- rules ----------

function isStaff(user: DemoUser, item: DemoItem): boolean {
  return user.staffOf === item.domainId;
}

// Staff see their department. Everyone sees the tickets they opened and what is assigned to them.
// Confidential items are for the requester, the person handling them and administrators.
function canSee(user: DemoUser, item: DemoItem): boolean {
  if (item.requester?.name === user.name || item.assigneeName === user.name) return true;
  if (user.roles.includes('SystemAdmin')) return true;
  return isStaff(user, item) && !item.isConfidential;
}

function inQueueOf(user: DemoUser, item: DemoItem): boolean {
  return isStaff(user, item) && !item.assigneeName && !isFinished(statusOf(item).category);
}

const { New, Open, InProgress, OnHold, Resolved, Closed, Cancelled } = StatusCategory;

// from category → the categories it may move to, and who may do it
const RULES: { from: StatusCategory[]; to: StatusCategory; name: string; by: 'staff' | 'requester' }[] = [
  { from: [New, Open], to: InProgress, name: 'Start work', by: 'staff' },
  { from: [OnHold], to: InProgress, name: 'Continue work', by: 'staff' },
  { from: [InProgress], to: Resolved, name: 'Mark as solved', by: 'staff' },
  { from: [InProgress], to: Closed, name: 'Mark as done', by: 'staff' }, // tasks and projects have no "resolved"
  { from: [InProgress], to: OnHold, name: 'Put on hold', by: 'staff' },
  { from: [Resolved], to: Closed, name: 'Confirm and close', by: 'requester' },
  { from: [Resolved], to: InProgress, name: 'It is not solved', by: 'requester' },
  { from: [New, Open], to: Cancelled, name: 'Cancel', by: 'requester' },
];

const HOLD_REASONS = [
  { id: 1, name: 'Waiting for an answer', requiresText: false },
  { id: 2, name: 'Waiting for a supplier', requiresText: false },
  { id: 3, name: 'Other', requiresText: true },
];

function movesFor(user: DemoUser, item: DemoItem): Move[] {
  const current = statusOf(item).category;
  const isRequester = item.requester?.name === user.name;
  const targets = statusesOf(item);
  const hasResolved = targets.some((s) => s.category === Resolved);

  return RULES
    .filter((rule) => rule.from.includes(current))
    .filter((rule) => (rule.by === 'staff' ? isStaff(user, item) && !!item.assigneeName : isRequester))
    .filter((rule) => !(current === InProgress && rule.to === Closed && hasResolved))
    .flatMap((rule) => {
      const target = targets.find((s) => s.category === rule.to);
      if (!target) return [];
      return [{
        transitionId: target.id,
        name: rule.name,
        toCategory: rule.to,
        requiresReason: rule.to === OnHold || rule.name === 'It is not solved',
        reasons: rule.to === OnHold ? HOLD_REASONS : [],
      }];
    });
}

// ---------- from the stored item to what the API returns ----------

const visibleTo = (user: DemoUser) => items.filter((i) => canSee(user, i));
const rowsOf = (user: DemoUser, kind: ItemKind) => visibleTo(user).filter((i) => i.kind === kind).map(toRow).sort(byDue);
const domainOf = (id: number): WorkDomain => DEMO_DOMAINS.find((d) => d.id === id)!;
const statusesOf = (item: DemoItem): WorkflowStatus[] => domainOf(item.domainId).statuses.filter((s) => s.itemKind === item.kind);
const statusOf = (item: DemoItem): WorkflowStatus => statusesOf(item).find((s) => s.id === item.statusId)!;
const priorityOf = (item: DemoItem): DomainPriority => domainOf(item.domainId).priorities.find((p) => p.id === item.priorityId)!;
const childrenOf = (item: DemoItem) => items.filter((i) => i.parentId === item.id);

// Earliest first. Items without a due time go last.
const byDue = (a: WorkItemRow, b: WorkItemRow) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999');

// Same rule as Project.ProgressPercent in the backend: closed / (all - cancelled).
function progressOf(item: DemoItem): number | null {
  if (item.kind !== ItemKind.Project) return null;
  const counted = childrenOf(item).filter((i) => statusOf(i).category !== Cancelled);
  const closed = counted.filter((i) => statusOf(i).category === Closed);
  return counted.length ? Math.round((closed.length / counted.length) * 100) : 0;
}

function toRow(item: DemoItem): WorkItemRow {
  const status = statusOf(item);
  const priority = priorityOf(item);
  return {
    id: item.id,
    kind: item.kind,
    referenceNo: item.referenceNo,
    title: item.title,
    workDomainId: item.domainId,
    workDomainName: domainOf(item.domainId).name,
    statusName: status.name,
    statusCategory: status.category,
    priorityName: priority.name,
    priorityLevel: priority.level,
    isConfidential: item.isConfidential,
    teamName: item.teamName,
    assigneeName: item.assigneeName,
    dueAt: item.dueAt,
    progressPercent: progressOf(item),
  };
}

function details(user: DemoUser, item: DemoItem): WorkItemDetails {
  const staff = isStaff(user, item);
  const parent = items.find((i) => i.id === item.parentId);
  const tasks = childrenOf(item).filter((i) => canSee(user, i)).map(toRow).sort(byDue);

  return {
    ...toRow(item),
    description: item.description,
    createdAt: item.createdAt,
    createdByName: item.createdByName,
    rowVersion: item.version.toString(),
    canClaim: inQueueOf(user, item),
    canCommentInternally: staff && item.kind === ItemKind.Ticket,
    moves: movesFor(user, item),
    comments: item.comments.filter((c) => staff || c.visibility === CommentVisibility.Public),
    history: item.history,

    ticket: item.kind === ItemKind.Ticket
      ? {
          typeName: item.typeName!,
          categoryName: item.categoryName!,
          requesterName: item.requester!.name,
          requesterDepartmentName: item.requester!.department,
          requesterCompanyName: item.requester!.company,
          firstRespondedAt: item.firstRespondedAt ?? null,
          tasks,
        }
      : null,

    task: item.kind === ItemKind.Task
      ? {
          parent: parent && canSee(user, parent)
            ? { id: parent.id, kind: parent.kind, referenceNo: parent.referenceNo, title: parent.title }
            : null,
          isMandatory: true,
          startDate: item.startDate ?? null,
          estimatedHours: item.estimatedHours ?? null,
        }
      : null,

    project: item.kind === ItemKind.Project
      ? {
          typeName: item.projectType!,
          managerName: item.assigneeName!,
          ownerDepartmentName: domainOf(item.domainId).name,
          plannedStart: item.plannedStart!,
          plannedEnd: item.dueAt!,
          tasks,
        }
      : null,
  };
}
