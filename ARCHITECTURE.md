# ERP Frontend Architecture

Angular 21, standalone components, signals and reactive forms, for the backend `ErpSystem.API` (.NET).

**The main rule: the app has only what the backend has finished.** No page, service, model or sample data is
added before its endpoint exists. Today that is sign-in.

This file explains where code goes and why. To run the project, see [README.md](README.md).

## 1. The folders

```
src/app/
├── core/        app-wide code without UI
├── shared/      reusable UI without business rules
├── layouts/     the page frames: sign-in frame, main frame
├── features/    the pages
├── app.config.ts   HTTP interceptors and router setup
├── app.routes.ts   the list of pages and modules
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
the same thing, move it to `core` or `shared`.

## 2. Pages

| Page | Folder | Endpoint |
|---|---|---|
| Sign in | `features/auth/login` | `POST /auth/login` |
| Change password, the first time and any time | `features/auth/change-password` | `POST /auth/change-password` |
| Profile: the roles, and the link to change the password | `features/profile` | none, the roles are in the access token |

The profile is the first page after sign-in, because no other page has an endpoint yet.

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
ErpSystem.API        through proxy.conf.json in development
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
First password changed? ── no ──▶ /auth/change-password
    │ yes
    ▼
Page opens
```

- `AuthService` holds the session in a signal. `isLoggedIn`, `mustChangePassword` and `roles` are computed from it.
- `authGuard` protects everything inside the main layout, and opens the change password page while the first
  password is not changed. `signedInGuard` protects the change password page.
- The roles are read from the access token: `SystemAdmin`, `HrAdmin` and `Employee`. A user can have several.
- Hiding something on the screen is only for convenience. **The backend must check permissions itself.**
- A guard for the pages of each person comes with `GET /me/access` (LG-06).

Where the tokens are:

| Token | Where | Lives |
|---|---|---|
| Access token | memory only, in `AuthService`. **Never in localStorage** | 15 minutes |
| Refresh token | the HttpOnly cookie `erp_refresh`. Only the browser touches it | 3 hours without use, 12 hours in all |

- After a reload the memory is empty, so `provideAppInitializer` asks for a new access token with the cookie
  **before** the first page opens.
- Only a refresh that answers 401 signs the person out. A server that does not answer does not.
- A request that the screen sends by itself, such as a count that updates, uses `inBackground()`. It never
  refreshes, because a refresh counts as use and would keep the session alive.

## 5. State

There is no state library. Signals and services are enough:

| State | Where |
|---|---|
| Belongs to one page (loading, error message) | signals in the component |
| Used by the whole app (session, toasts, confirm dialog) | a signal in a `core` service, changed only through its methods |

## 6. Page patterns

**Form page** (copy `change-password`): check the simple rules on the page, show the server's message at the
form, and disable the button while sending. If leaving would lose typed data, add `unsavedChangesGuard` to the route.

**Dialogs:** use `<app-modal>`. For yes/no questions use `ConfirmService.ask()`, never the browser's `confirm()`.

## 7. Naming

| Kind | File | Class |
|---|---|---|
| Page or component | `change-password.ts` / `.html` / `.css` | `ChangePassword` |
| Service | `auth.service.ts` | `AuthService` |
| Model | `auth.model.ts` | `LoginRequest`, `LoginResponse` |
| Module routes | `<module>.routes.ts` | `<module>Routes` |
| Test | next to the file, `.spec.ts` | |

## 8. Design and wording

- Ink on white paper. Colours, fonts and the shared classes are in `src/styles.css`. Use them first. A component
  gets its own CSS file only for layout that no other page needs.
- Red (`--late`) is only for errors and destructive buttons.
- The fonts, Alexandria and IBM Plex Sans, are in `public/fonts` and include Arabic. Text typed by users
  gets `dir="auto"`, so Arabic reads from right to left.
- Buttons say what happens: "Change password". Not "Submit" or "OK".
- An error says what happened and what to do next.
- Normal sentence capitals, no all-caps labels.

## 9. Add a new module

Only after its endpoints are finished in the backend. Read the real controller first. Example: Assets.

1. **Model:** `core/models/asset.model.ts`, with the shapes that the endpoint really returns
2. **Endpoints:** an `assets` block in `core/api/api-endpoints.ts`
3. **Service:** `core/services/asset.service.ts`
4. **Pages:** `features/assets/asset-list/` and so on
5. **Routes:** `features/assets/assets.routes.ts`, then one `loadChildren` entry in `app.routes.ts`.
   Put fixed paths (`new`) before paths with an id (`:id`)
6. **Navigation:** a link in `layouts/main-layout`

## 10. The backend today

Read from `AuthController.cs` on 2026-12-28. All paths start with `/api/v1`.

| Request | Body | Success |
|---|---|---|
| `POST /auth/login` | `{ userNameOrEmail, password }` | `LoginResponse`, and the cookie |
| `POST /auth/refresh` | none | `LoginResponse`, and a new cookie |
| `POST /auth/logout` | none | 204, and the cookie is deleted |
| `POST /auth/change-password` | `{ currentPassword, newPassword, confirmPassword }` | `LoginResponse`, and a new cookie |

- Success is `{ success, message, data }`. A refusal is `{ success, message, code, errors }`.
- **No CORS.** The cookie is `SameSite=Strict`, so the page and the API must have one address. In development
  `proxy.conf.json` passes `/api` to `https://localhost:7204`.
