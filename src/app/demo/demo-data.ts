import { CurrentUser } from '../core/models/auth.model';
import { WorkDomain, WorkflowStatus } from '../core/models/work-domain.model';
import {
  CommentVisibility,
  HistoryEntry,
  ItemKind,
  PriorityLevel,
  StatusCategory,
  WorkItemComment,
} from '../core/models/work-item.model';

// Sample data for development only. Every person and item here is invented.

export const DEMO_PASSWORD = 'demo';

export interface DemoUser extends CurrentUser {
  description: string;       // shown on the sign-in page
  staffOf: number | null;    // the department whose items this person handles
}

export const DEMO_USERS: DemoUser[] = [
  {
    userId: 'demo-karim', userName: 'karim', roles: ['Employee'], employeeId: 11, name: 'Karim Adel',
    email: 'karim@example.com', jobTitle: 'Support Engineer', departmentName: 'Information Technology',
    companyName: 'Head Office', staffOf: 1, description: 'IT support engineer, handles tickets and tasks',
  },
  {
    userId: 'demo-mona', userName: 'mona', roles: ['Employee'], employeeId: 21, name: 'Mona Samir',
    email: 'mona@example.com', jobTitle: 'Operations Coordinator', departmentName: 'Operations',
    companyName: 'Alexandria Branch', staffOf: null, description: 'Employee in Operations, opens tickets',
  },
  {
    userId: 'demo-salma', userName: 'salma', roles: ['SystemAdmin', 'Employee'], employeeId: 1, name: 'Salma Nabil',
    email: 'salma@example.com', jobTitle: 'IT Manager', departmentName: 'Information Technology',
    companyName: 'Head Office', staffOf: 1, description: 'IT manager and system administrator, also sees Setup',
  },
];

// ---------- Departments ----------

const { New, Open, InProgress, OnHold, Resolved, Closed, Cancelled } = StatusCategory;
const { Ticket, Task, Project } = ItemKind;

// Ids are built from the department and the position, so they are stable: IT tickets 101, 102...
function statuses(domainId: number, kind: ItemKind, names: [string, StatusCategory][]): WorkflowStatus[] {
  return names.map(([name, category], index) => ({
    id: domainId * 1000 + kind * 100 + index,
    itemKind: kind,
    category,
    name,
    sortOrder: index,
  }));
}

function taskAndProjectStatuses(domainId: number): WorkflowStatus[] {
  return [
    ...statuses(domainId, Task, [
      ['To do', New], ['In progress', InProgress], ['Blocked', OnHold], ['Done', Closed], ['Cancelled', Cancelled],
    ]),
    ...statuses(domainId, Project, [
      ['Planned', New], ['Active', InProgress], ['Paused', OnHold], ['Completed', Closed], ['Cancelled', Cancelled],
    ]),
  ];
}

function priorities(domainId: number, names: [string, string, string, string]) {
  return names.map((name, index) => ({
    id: domainId * 10 + index + 1,
    name,
    level: (index + 1) as PriorityLevel,
    isDefault: index + 1 === PriorityLevel.Normal,
  }));
}

export const DEMO_DOMAINS: WorkDomain[] = [
  {
    id: 1, code: 'IT', name: 'Information Technology', companyName: 'Head Office', isActive: true,
    ticketsEnabled: true, tasksEnabled: true, projectsEnabled: true, slaEnabled: true,
    ticketTypes: [{ id: 11, name: 'Problem' }, { id: 12, name: 'Request' }, { id: 13, name: 'Question' }],
    categories: [
      { id: 11, name: 'Computers and printers', defaultPriorityId: null, isConfidential: false },
      { id: 12, name: 'Network and internet', defaultPriorityId: 12, isConfidential: false },
      { id: 13, name: 'Accounts and access', defaultPriorityId: null, isConfidential: false },
      { id: 14, name: 'Security incident', defaultPriorityId: 11, isConfidential: true },
    ],
    priorities: priorities(1, ['Critical', 'High', 'Normal', 'Low']),
    statuses: [
      ...statuses(1, Ticket, [
        ['New', New], ['Assigned', Open], ['Working on it', InProgress], ['Waiting for requester', OnHold],
        ['Solved', Resolved], ['Closed', Closed], ['Cancelled', Cancelled],
      ]),
      ...taskAndProjectStatuses(1),
    ],
  },
  {
    id: 2, code: 'HR', name: 'Human Resources', companyName: 'Head Office', isActive: true,
    ticketsEnabled: true, tasksEnabled: true, projectsEnabled: false, slaEnabled: true,
    ticketTypes: [{ id: 21, name: 'Request' }, { id: 22, name: 'Question' }],
    categories: [
      { id: 21, name: 'Leave and attendance', defaultPriorityId: null, isConfidential: false },
      { id: 22, name: 'Letters and certificates', defaultPriorityId: 24, isConfidential: false },
      { id: 23, name: 'Salary', defaultPriorityId: null, isConfidential: true },
    ],
    priorities: priorities(2, ['Emergency', 'Urgent', 'Standard', 'Can wait']),
    statuses: [
      ...statuses(2, Ticket, [
        ['Received', New], ['Under review', InProgress], ['Waiting for documents', OnHold],
        ['Answered', Resolved], ['Closed', Closed], ['Withdrawn', Cancelled],
      ]),
      ...taskAndProjectStatuses(2),
    ],
  },
  {
    id: 3, code: 'PROC', name: 'Procurement', companyName: 'Head Office', isActive: true,
    ticketsEnabled: true, tasksEnabled: true, projectsEnabled: true, slaEnabled: false,
    ticketTypes: [{ id: 31, name: 'Purchase request' }, { id: 32, name: 'Question' }],
    categories: [
      { id: 31, name: 'Office supplies', defaultPriorityId: null, isConfidential: false },
      { id: 32, name: 'Equipment', defaultPriorityId: null, isConfidential: false },
      { id: 33, name: 'Supplier question', defaultPriorityId: 34, isConfidential: false },
    ],
    priorities: priorities(3, ['Stops work', 'High', 'Normal', 'Low']),
    statuses: [
      ...statuses(3, Ticket, [
        ['Requested', New], ['Getting quotes', InProgress], ['Waiting for approval', OnHold],
        ['Ordered', Resolved], ['Delivered', Closed], ['Cancelled', Cancelled],
      ]),
      ...taskAndProjectStatuses(3),
    ],
  },
];

// ---------- Items ----------

export interface DemoItem {
  id: number;
  kind: ItemKind;
  domainId: number;
  referenceNo: string;
  title: string;
  description: string | null;
  statusId: number;
  priorityId: number;
  isConfidential: boolean;
  teamName: string | null;
  assigneeName: string | null;
  dueAt: string | null;
  createdAt: string;
  createdByName: string;
  version: number;
  comments: WorkItemComment[];
  history: HistoryEntry[];

  // tickets
  typeName?: string;
  categoryName?: string;
  requester?: { name: string; department: string; company: string };
  firstRespondedAt?: string | null;

  // tasks
  parentId?: number;
  startDate?: string;
  estimatedHours?: number;

  // projects
  projectType?: string;
  plannedStart?: string;
}

const HOUR = 3_600_000;

// Times are counted from now, so the sample always looks current.
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();
const day = (days: number) => at(days * 24).slice(0, 10);

export const DEMO_TEAMS: Record<number, string> = { 1: 'IT Support', 2: 'HR Services', 3: 'Purchasing' };

const mona = { name: 'Mona Samir', department: 'Operations', company: 'Alexandria Branch' };
const tarek = { name: 'Tarek Fouad', department: 'Finance', company: 'Head Office' };
const huda = { name: 'Huda Mostafa', department: 'Sales', company: 'Head Office' };

// kind letter of the reference number: T = ticket, K = task, P = project
export const KIND_LETTER = { [Ticket]: 'T', [Task]: 'K', [Project]: 'P' };

export function referenceNo(kind: ItemKind, domainId: number, number: number): string {
  const code = DEMO_DOMAINS.find((d) => d.id === domainId)!.code;
  return `${code}-${KIND_LETTER[kind]}-${new Date().getFullYear()}-${number.toString().padStart(6, '0')}`;
}

type Seed = Partial<DemoItem> & Pick<DemoItem, 'kind' | 'domainId' | 'title'> & {
  status: number;   // position in the department's list of statuses
  priority: PriorityLevel;
  age: number;      // hours since it was created
};

function item(id: number, seed: Seed): DemoItem {
  const { status, priority, age, ...rest } = seed;
  const createdByName = seed.createdByName ?? seed.requester?.name ?? 'Salma Nabil';

  return {
    id,
    referenceNo: referenceNo(seed.kind, seed.domainId, 100 + id),
    description: null,
    statusId: seed.domainId * 1000 + seed.kind * 100 + status,
    priorityId: seed.domainId * 10 + priority,
    isConfidential: false,
    teamName: DEMO_TEAMS[seed.domainId],
    assigneeName: null,
    dueAt: null,
    createdAt: at(-age),
    version: 1,
    comments: [],
    history: [{ id: 1, text: 'Created', actorName: createdByName, occurredAt: at(-age) }],
    ...rest,
    createdByName,
  };
}

const say = (id: number, authorName: string, hoursAgo: number, body: string, visibility = CommentVisibility.Public) =>
  ({ id, authorName, body, visibility, createdAt: at(-hoursAgo) });

export function createDemoItems(): DemoItem[] {
  const { Critical, High, Normal, Low } = PriorityLevel;
  const karim = 'Karim Adel';
  const salma = 'Salma Nabil';

  return [
    // IT tickets
    item(1, {
      kind: Ticket, domainId: 1, title: 'The warehouse label printer prints blank labels', status: 2, priority: High, age: 26,
      typeName: 'Problem', categoryName: 'Computers and printers', requester: mona, assigneeName: karim, dueAt: at(3),
      description: 'It started yesterday after we changed the label roll. Restarting the printer did not help.\n\nWe have 40 shipments waiting for labels.',
      firstRespondedAt: at(-25),
      comments: [
        say(1, karim, 25, 'Thanks, Mona. Which roll size did you put in?'),
        say(2, 'Mona Samir', 24, '100 × 50 mm, the same as before, from the new supplier.'),
        say(3, karim, 5, 'Probably direct thermal paper in a ribbon printer. Checking the stock of ribbons.', CommentVisibility.Internal),
      ],
    }),
    item(2, {
      kind: Ticket, domainId: 1, title: 'الإنترنت بطيء في الدور الثالث', status: 0, priority: High, age: 9,
      typeName: 'Problem', categoryName: 'Network and internet', requester: tarek, dueAt: at(-2),
      description: 'السرعة ضعيفة من الصبح، والمكالمات بتقطع.',
    }),
    item(3, {
      kind: Ticket, domainId: 1, title: 'Give the new sales assistant access to the shared folder', status: 0, priority: Normal, age: 2,
      typeName: 'Request', categoryName: 'Accounts and access', requester: huda, dueAt: at(28),
    }),
    item(4, {
      kind: Ticket, domainId: 1, title: 'Suspicious email asking for passwords', status: 2, priority: Critical, age: 4,
      typeName: 'Problem', categoryName: 'Security incident', requester: tarek, assigneeName: salma, dueAt: at(1), isConfidential: true,
      description: 'Three people in Finance received it. Nobody opened the link.',
    }),
    item(5, {
      kind: Ticket, domainId: 1, title: 'Replace the keyboard at reception', status: 3, priority: Low, age: 70,
      typeName: 'Request', categoryName: 'Computers and printers', requester: huda, assigneeName: karim, dueAt: at(50),
    }),
    item(6, {
      kind: Ticket, domainId: 1, title: 'Laptop does not wake up after sleep', status: 4, priority: Normal, age: 96,
      typeName: 'Problem', categoryName: 'Computers and printers', requester: mona, assigneeName: karim, dueAt: at(20),
      comments: [say(1, karim, 6, 'I updated the graphics driver and it now wakes up every time. Please try it today.')],
    }),
    item(7, {
      kind: Ticket, domainId: 1, title: 'Install the accounting add-in on two computers', status: 5, priority: Normal, age: 240,
      typeName: 'Request', categoryName: 'Computers and printers', requester: tarek, assigneeName: karim,
    }),
    item(8, {
      kind: Ticket, domainId: 1, title: 'How do I open my mail on my phone?', status: 0, priority: Low, age: 20,
      typeName: 'Question', categoryName: 'Accounts and access', requester: huda, dueAt: at(60),
    }),
    // HR and Procurement tickets
    item(9, {
      kind: Ticket, domainId: 2, title: 'Employment letter for a visa application', status: 1, priority: Normal, age: 30,
      typeName: 'Request', categoryName: 'Letters and certificates', requester: mona, assigneeName: 'Yasmin Reda', dueAt: at(40),
      description: 'In English, addressed to the embassy.',
    }),
    item(10, {
      kind: Ticket, domainId: 2, title: 'Two leave days are missing from my balance', status: 3, priority: Normal, age: 120,
      typeName: 'Question', categoryName: 'Leave and attendance', requester: { name: karim, department: 'Information Technology', company: 'Head Office' },
      assigneeName: 'Yasmin Reda', dueAt: at(12),
    }),
    item(11, {
      kind: Ticket, domainId: 3, title: 'Safety shoes for four new warehouse workers', status: 2, priority: High, age: 52,
      typeName: 'Purchase request', categoryName: 'Equipment', requester: mona, assigneeName: 'Omar Hany',
    }),

    // Projects
    item(12, {
      kind: Project, domainId: 1, title: 'Move the Alexandria branch to the new network', status: 1, priority: High, age: 500,
      assigneeName: salma, projectType: 'Infrastructure', plannedStart: day(-20), dueAt: day(25),
      description: 'New cabinet, new switches and separate Wi-Fi for visitors. The branch keeps working during the move.',
    }),
    item(13, {
      kind: Project, domainId: 3, title: 'Agree yearly prices with office suppliers', status: 0, priority: Normal, age: 200,
      assigneeName: 'Omar Hany', projectType: 'Supplier agreement', plannedStart: day(5), dueAt: day(60),
    }),

    // Tasks
    item(14, { kind: Task, domainId: 1, title: 'Order printer ribbons, 110 mm', status: 1, priority: High, age: 5, parentId: 1, assigneeName: karim, dueAt: day(0), estimatedHours: 1 }),
    item(15, { kind: Task, domainId: 1, title: 'Draw the cabling plan', status: 3, priority: Normal, age: 480, parentId: 12, assigneeName: karim, dueAt: day(-12), estimatedHours: 12 }),
    item(16, { kind: Task, domainId: 1, title: 'Install the network cabinet', status: 1, priority: High, age: 400, parentId: 12, assigneeName: karim, startDate: day(-3), dueAt: day(-1), estimatedHours: 16 }),
    item(17, { kind: Task, domainId: 1, title: 'Set up the visitor Wi-Fi', status: 0, priority: Normal, age: 400, parentId: 12, dueAt: day(9), estimatedHours: 6 }),
    item(18, { kind: Task, domainId: 1, title: 'Get the building permit for outside cables', status: 2, priority: High, age: 400, parentId: 12, assigneeName: salma, dueAt: day(4) }),
    item(19, { kind: Task, domainId: 1, title: 'Move the accounting computers on a weekend', status: 0, priority: Normal, age: 400, parentId: 12, dueAt: day(18), estimatedHours: 8 }),
    item(20, { kind: Task, domainId: 3, title: 'Ask three suppliers for paper prices', status: 0, priority: Normal, age: 100, parentId: 13, assigneeName: 'Omar Hany', dueAt: day(8), createdByName: 'Omar Hany' }),
  ];
}
