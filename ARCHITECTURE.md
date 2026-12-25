# ERP Frontend Architecture

Angular 21, standalone components, signals and reactive forms. The modules and pages follow the
domain models of the backend, `ErpSystem.API` (.NET): departments that serve others, and the tickets,
tasks and projects they work on.

This file explains where code goes and why. To run the project, see [README.md](README.md).

## 1. The four folders

```
src/app/
├── core/        app-wide code without UI
├── shared/      reusable UI without business rules
├── layouts/     the page frames: sign-in frame, module bar + page tabs frame
├── features/    the ERP modules and their pages
├── demo/        sample data for development, until the backend is ready
├── app.config.ts   HTTP interceptors and router setup
├── app.routes.ts   the list of modules
└── app.ts          router outlet + toast + confirm dialog
```

**Which folder does a new file go in?**

| The file... | Goes in |
|---|---|
| calls the API or keeps app-wide state | `core/services` |
| describes the shape of data | `core/models` |
| builds a URL | `core/api/api-endpoints.ts` (the only place) |
| decides who can open a page | `core/guards` |
| is UI used by two or more modules, with no business rules | `shared/components` |
| is a page or dialog of one module | `features/<module>/<area>/<page>` |

**Who may import what**

```
features ──▶ shared ──▶ core
    └──────────────────▶ core
layouts ───────────────▶ core
```

`core` never imports from `features`, and one module never imports from another. If two modules need
the same thing, move it to `core` or `shared`. This keeps modules independent, so changing one
module can't break another. Only `app.config.ts` and the
sign-in page use `demo`, so it is easy to delete later.

## 2. Modules

| Module | Folder | Status |
|---|---|---|
| Home (your work) | `features/home` | Built |
| Work management | `features/work-management` | Tickets, task board, projects and the detail page built |
| Setup | `features/setup` | Read-only list of service departments, for administrators |
| Sign-in, profile | `features/auth`, `features/profile` | Built |
| Assets | `features/assets` | Planned, next |
| Inventory | `features/inventory` | Planned, after assets |

Not built yet in work management: creating tasks and projects, assigning an item to someone else,
attachments, and editing departments, teams and workflows.

```
features/work-management/
├── work-management.routes.ts
├── tickets/      ticket-list, ticket-form
├── tasks/        task-board
├── projects/     project-list
└── work-item/    what all three share
    ├── work-item-detail/   the page of one ticket, task or project
    ├── status-track/       the path through the department's statuses
    └── move-dialog/        asks for the reason of a step
```

Each module has its own routes file, loaded only when the user opens that module. The first page load
stays small, and `app.routes.ts` gets one entry per module instead of one per page.

### The words of work management

| Word | Meaning | Backend |
|---|---|---|
| Work item | The shared header of a ticket, task or project. One detail page shows all three | `WorkItem`, `ItemKind` |
| Department | Offers services, with its own categories, priorities and statuses | `WorkDomain` |
| Status | The department's own name. IT says "Working on it", HR says "Under review" | `WorkflowStatus` |
| Status category | One of seven fixed values behind every status name | `StatusCategory` |
| Step (move) | A button such as "Put on hold". It may ask for a reason | `WorkflowTransition` |
| Team queue | Items a team received and nobody took yet | team set, assignee empty |

Two rules follow from this:

- **Never compare status or priority names in code.** Departments can rename them. Use
  `statusCategory` and `priorityLevel`.
- **The backend decides which steps are allowed.** The page draws one button for each entry in `moves`
  and never works out the workflow itself. `canClaim` and `canCommentInternally` work the same way.

## 3. How a request flows

```
Component
   │ calls a method
   ▼
Service              uses API.<resource>.<action>, unwraps ApiResponse<T>
   │
   ▼
errorInterceptor     shows the error toast, only when the request finally fails
   │
   ▼
authInterceptor      adds the Bearer token, refreshes it and retries once on 401
   │
   ▼
ErpSystem.API        or demoApiInterceptor, when useDemoApi is true (section 9)
```

- Components never use `HttpClient` and never write a URL.
- Services return the data itself. They return the whole `ApiResponse<T>` only when the page shows
  the server's message.
- Components don't show error toasts. They stop their spinner, and show a message on the page only
  when it would otherwise be blank or when the user must act (for example on 409).

**Why this interceptor order:** `errorInterceptor` is on the outside, so an expired token that is
refreshed successfully never shows an error to the user.

## 4. Sign-in and permissions

```
Open a page
    │
    ▼
Signed in? ── no ──▶ /auth/login?returnUrl=<page>
    │ yes
    ▼
Admin page and not an admin? ── yes ──▶ /forbidden
    │ no
    ▼
Page opens
```

- `AuthService` holds the user in a signal. `isLoggedIn`, `isAdmin` and `displayName` are computed from it.
- `authGuard` protects everything inside the main layout. `adminGuard` protects admin pages.
- `unsavedChangesGuard` asks before leaving a form with changes.
- Hiding a button with `@if (isAdmin())` is only for convenience. **The backend must check permissions itself.**
- The roles come from the backend: `SystemAdmin`, `HrAdmin` and `Employee`. A user can have several, and
  `isAdmin` means `SystemAdmin`. If the ERP needs permissions per module, extend
  `AuthService` and add a guard next to `adminGuard`. Pages keep reading from `AuthService`.
- The tokens are in `localStorage` with the prefix `erp.`, so they don't mix with the asset frontend's `ams.` keys.

## 5. State

There is no state library. Signals and services are enough:

| State | Where |
|---|---|
| Belongs to one page (rows, filters, loading) | signals in the component |
| Used by the whole app (user, toasts, confirm dialog) | a signal in a `core` service, changed only through its methods |
| Departments with their categories, priorities and statuses | `WorkDomainService`, loaded once and cached; call `clearCache()` after changing them |
| The open view of the ticket list | the URL (`/work/tickets?view=queue`), so it can be linked and Back works |

## 6. Page patterns

**List page** (copy `ticket-list`): one `filters` signal. `patchFilters()` changes a filter, returns to
page 1 and reloads. Search waits 350 ms after the last key. The data area has four states in this order:
loading, error, empty, data. Paging uses `<app-pager>`, rows use `<app-work-item-table>`.

**Form page** (copy `ticket-form`): form values are strings, because that is what inputs return, and are
converted when the request is built. Validators use the same limits as the backend. The route has
`unsavedChangesGuard`.

**Changing an item** (see `save()` in `work-item-detail`): send the `rowVersion` that was loaded. The API
returns the updated item and the page shows it. If someone else saved first, the API answers 409 and the
page offers to load the latest version.

**Dialogs:** use `<app-modal>`. For yes/no questions use `ConfirmService.ask()`, never the browser's
`confirm()`.

## 7. Naming

| Kind | File | Class |
|---|---|---|
| Page or component | `ticket-list.ts` / `.html` / `.css` | `TicketList` |
| Service | `ticket.service.ts` | `TicketService` |
| Model | `work-item.model.ts` | `WorkItemRow`, `WorkItemDetails`, `CreateTicketRequest` |
| Module routes | `work-management.routes.ts` | `workManagementRoutes` |
| Test | next to the file, `.spec.ts` | |

## 8. Design and wording

The look comes from multi-part paper forms: each kind of work has its own paper colour, everywhere.

| | Colour | CSS class |
|---|---|---|
| Ticket | yellow | `kind-ticket` |
| Task | pink | `kind-task` |
| Project | green | `kind-project` |

- The class sets `--paper`. The open tab, the page band and the row marks all use that variable. Take the
  class from `KIND_INFO[item.kind].cssClass`.
- Colours, fonts and the shared classes are in `src/styles.css`. Use them first. A component gets its own
  CSS file only for layout that no other page needs.
- Red (`--late`) is only for overdue work, errors and destructive buttons.
- The fonts, Alexandria and IBM Plex Sans, are in `public/fonts` and include Arabic. Text typed by users
  gets `dir="auto"`, so Arabic reads from right to left.

Wording:

- Buttons say what happens: "Open ticket", "Assign to me", "Load latest version". Not "Submit" or "OK".
- An error says what happened and what to do next. An empty page says what will appear there.
- One word per thing: ticket, task, project, department, team queue, handled by.
- Normal sentence capitals, no all-caps labels.

## 9. Demo data

The backend has no sign-in or work management endpoints yet, so in development the app answers its own
requests with sample data.

```
environment.development.ts   useDemoApi: true  ──▶ demoApiInterceptor answers
                             useDemoApi: false ──▶ the request goes to ErpSystem.API
```

- Services and pages are the same in both cases.
- Changes stay in the browser tab. Sign-in names are in the [README](README.md).
- `angular.json` swaps `demo.ts` (empty) with `demo.development.ts` in development, so the production
  build contains no demo users or data.
- When the backend is complete, delete `src/app/demo`, `useDemoApi`, the swap in `angular.json`,
  `demoInterceptors` in `app.config.ts`, `accounts` in the sign-in page, and the "Demo data" label in
  the main layout.

## 10. Add a new module

Example: Assets.

1. **Model:** `core/models/asset.model.ts` with the row, details, requests, filters and default filters
2. **Endpoints:** an `assets` block in `core/api/api-endpoints.ts`
3. **Service:** `core/services/asset.service.ts`
4. **Pages:** `features/assets/asset-list/` and so on, using the patterns in section 6
5. **Routes:** `features/assets/assets.routes.ts`, then one `loadChildren` entry in `app.routes.ts`.
   Put fixed paths (`new`) before paths with an id (`:id`)
6. **Navigation:** an entry in `MODULES` in `layouts/main-layout/main-layout.ts`

## 11. What the backend must provide

`ErpSystem.API` has the domain models but no controllers yet, so everything below is **what the frontend
expects, not what exists**. If the API ends up different, change `api-endpoints.ts`, the model and the
service. The pages mostly stay the same.

- **CORS** that allows `http://localhost:4200`.
- **One envelope** for every response except sign-in: `ApiResponse<T>` = `{ success, message, data }`.
- **One paging shape** inside `data`: `{ items, totalCount, page, pageSize, totalPages }`.
- **Errors** with `errors` (validation), `message`, `detail` or `title`. The toast shows the first one it finds.
- **409** when `rowVersion` is old, **404** for an item the user may not see.

All paths start with `/api/v1`. The types are in `core/models`.

| Request | Returns |
|---|---|
| `POST /auth/login`, `POST /auth/refresh` | `AuthResponse`, without the envelope |
| `POST /auth/logout` | nothing |
| `GET /auth/me` | `CurrentUser`, without the envelope |
| `GET /work-domains` | `WorkDomain[]` with categories, priorities and statuses |
| `GET /work-items/mine` | `MyWork`: assigned, queue, requested |
| `GET /tickets` with the fields of `TicketFilters` as query parameters | a page of `WorkItemRow` |
| `POST /tickets` with `CreateTicketRequest` | `WorkItemDetails` |
| `GET /tasks`, `GET /projects` | `WorkItemRow[]` |
| `GET /work-items/{id}` | `WorkItemDetails` |
| `POST /work-items/{id}/moves` with `MoveRequest` | the updated `WorkItemDetails` |
| `POST /work-items/{id}/claim` with `{ rowVersion }` | the updated `WorkItemDetails` |
| `POST /work-items/{id}/comments` with `AddCommentRequest` | the updated `WorkItemDetails` |

The backend must filter by permission itself: confidential items, internal comments and the allowed `moves`
are decided there, not in the page.
