import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes-guard';

// The same page shows one ticket, one task or one project, because the backend
// keeps their header, comments and history in the same tables.
const workItemDetail = () =>
  import('./work-item/work-item-detail/work-item-detail').then((m) => m.WorkItemDetail);

// Every path here starts with /work (set in app.routes.ts).
export const workManagementRoutes: Routes = [
  { path: '', redirectTo: 'tickets', pathMatch: 'full' },

  {
    path: 'tickets',
    loadComponent: () => import('./tickets/ticket-list/ticket-list').then((m) => m.TicketList),
  },
  {
    // Before tickets/:id, otherwise "new" would be read as an id.
    path: 'tickets/new',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./tickets/ticket-form/ticket-form').then((m) => m.TicketForm),
  },
  { path: 'tickets/:id', loadComponent: workItemDetail },

  {
    path: 'tasks',
    loadComponent: () => import('./tasks/task-board/task-board').then((m) => m.TaskBoard),
  },
  { path: 'tasks/:id', loadComponent: workItemDetail },

  {
    path: 'projects',
    loadComponent: () => import('./projects/project-list/project-list').then((m) => m.ProjectList),
  },
  { path: 'projects/:id', loadComponent: workItemDetail },
];
