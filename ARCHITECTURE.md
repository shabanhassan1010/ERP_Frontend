# ERP Frontend Architecture

Angular 21, standalone components, signals and reactive forms, for the backend `ErpSystem.API` (.NET).

**The main rule: the app has only what the backend has finished.** No page, service, model or sample data is
added before its endpoint exists. Today that is sign-in, the pages of each person,
the dashboard, companies, branches, departments, job titles, employees, teams, work domains, the logins of employees and HR, and the bell.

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
| holds the words of the screen, in English and Arabic | `core/i18n` (section 8) |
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
| Dashboard (`dashboard`): the numbers of each person, and the people of one department | `features/dashboard` | `GET /dashboard`, `GET /dashboard/departments/{id}` |
| Profile: the login roles, the position, and the link to change the password | `features/profile` | `GET /me/profile`, each time it opens. The roles are in the access token |
| People (`people`): five lists, each with a form dialog. Their links are under People in the menu | `features/people` | `/companies`, `/branches`, `/departments`, `/job-titles`, `/employees` |
| Teams (`teams`): the list, and the page of one team | `features/teams` | `/teams` |
| Work domains (`work-domains`): the departments that offer a service, and the page of one: what is missing, who has a role, and its settings | `features/work-domains` | `/work-domains`, and `/departments` for the choice of a new one |
| Logins (`users`): the list, a new login for an employee or for HR, the link of a login to an employee, change roles, reset a password, and disable or enable a login | `features/users` | `/users`, and `/employees?hasLogin=false` for the choice of the employee |

The first page after sign-in is `homePage` from `GET /me/access`: the dashboard, or the profile for a regular employee. The backend can also change the
owner of a company. The app has no screen for it on purpose: the owner does not change.

The frame around these pages, `layouts/main-layout`, shows the menu and the person's name from `GET /me/access`, the
bell (`layouts/notification-bell`) from `/me/notifications`, and the buttons for the language and the dark mode
(`layouts/display-options`). The sign-in frame has those two buttons too.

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
GET /me/access, once after a sign-in or a reload
    │
    ▼
Is the page in my pages? ── no ──▶ /forbidden
    │ yes
    ▼
Page opens
```

- `AuthService` holds the session in a signal. `isLoggedIn`, `mustChangePassword` and `roles` are computed from it.
- `authGuard` protects everything inside the main layout, and opens the change password page while the first
  password is not changed. `signedInGuard` protects the change password page.
- The roles are read from the access token: `SystemAdmin`, `HrAdmin` and `Employee`. A user can have several.
- Hiding something on the screen is only for convenience. **The backend must check permissions itself.**
- `authGuard` also loads `GET /me/access` before the first page. `AuthService` keeps the answer: `can(page)` and `displayName`.
- **The menu** (`MENU` in `layouts/menu.ts`) shows a page only when it is built and its key is in the person's `pages`.
  A key without a screen is ignored. A page with `lists`, such as People, is a button that opens and closes its lists under it.
  They open by themselves on one of these lists and close on another page.
- **The route** of a page that not everybody has gets `canActivate: [pageGuard('<key>')]` with the same key. It is not
  `canMatch`, because that runs before `authGuard` has loaded the list. The profile has no guard: everybody has it, and
  Forbidden sends people there.
- **The first page**: `homeGuard` (`layouts/home-guard.ts`) on the address `/` opens `homePage`. Send people to `/` after sign-in, never to a
  fixed page. Without an answer, or for a page that is not built, it opens the profile.
- Never ask "is it an admin?" to open a page. Ask `can(page)`: the server decides who has a page.
- Inside People HR writes and the system admin only reads. `canEditOrganisation` draws or hides the buttons.
- When an admin changes somebody's roles, the old access token stops at once. The next request refreshes it, and nobody signs
  in again. The menu asks for `GET /me/access` after every refresh, and after a 403 without a `code`. It asks with
  `inBackground()`: if that fails, the old menu stays.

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

**List page** (copy `company-list`): the filters are one signal. `patchFilters()` goes back to page 1, `goToPage()` does
not, and both call `load()`. The page has four states: error, loading, empty and data. `<app-list-filters>` is the row
with the search and the status, and `<app-pager>` is the footer.

**Form** (copy `company-form`): one component for add and edit, inside `<app-form-page>`. The list opens it with `@if` and
closes it on `(saved)` or `(closed)`. It takes the place of the list, and a rule in `styles.css` hides the list behind it, so the
filters and the page of the list are still there afterwards. Two things are needed:

- The form is a direct part of the list's own element or its `.wrap`, and its `<form>` has `id="page-form"`. The Save button is in the
  head of the page, outside the form.
- The route of the list has `canDeactivate: [openFormGuard]`. A form has no address of its own: the Back button of the browser only
  closes it, and another page asks first when something was typed. When a save goes on to another page, the list
  clears `OpenFormService.current` before it navigates.

**Small task for one row** (copy `change-position`): a panel at the side, `<app-modal>`, such as Transfer or Reset password.

**Where an error shows.** Every error reaches the person, once:

| Request | Shown |
|---|---|
| With `shownOnPage()`: lists and forms | On the page or in the dialog, with `errorText(error)`. A toast would be behind the dialog |
| Without it, such as Deactivate | As a toast, by `errorInterceptor` |
| Any request that ends with 401 or 403 | As a toast, because another page opens and the page or dialog is gone |
| The first refresh, when the page opens and the server does not answer | As a toast above the sign-in form, by `AuthService.restore()` |
| The code of a page can't be loaded | As a toast, by `withNavigationErrorHandler` in `app.config.ts` |

- `errorText(error)` gives the message of the server: every field message of a 400, or else `message`. Only when there
  is none it uses our own words, so it is never empty.
- **When only the API is stopped**, the status is not 0: the proxy of `npm start` answers with an empty 500, and
  others with 502 to 504. `errorText` says for all of them that the server is not answering.
- A form shows its error with `<app-form-error [message]="errorMessage()" />`. It scrolls into view, because the button
  is at the bottom of a long dialog and the message at the top.
- **Somebody else saved the same row first**: the backend answers an edit with 409 and the code `CHANGED_BY_SOMEBODY_ELSE`. Only
  `PUT /teams/{id}` has it now; tickets will get it too. The form (example: `team-form.ts`) keeps the `rowVersion` that came with the values it shows
  and sends it back. `changedBySomebodyElse(error)` sets `[outdated]` of `<app-form-error>`, and that shows "Load again". What the
  person typed stays until they press it; then the form takes the new values and the new `rowVersion`. A 409 without the code is another rule.
- Never write `error: () => {}` for a request with `shownOnPage()`: nobody would see that error. Without it, that is
  fine, because the toast shows the reason. A list shows a failed filter dropdown with `filterError`.
- An error toast stays 10 seconds, others 4. The same message twice shows once.

**Dropdowns** ask with `FOR_DROPDOWN`: the first 100 active rows. A form that edits also shows the choice it has now,
when that one is inactive. More than 100 active rows needs a search box in place of the dropdown.

**Who an employee reports to** (`employee-form`): the department and the job title together decide it, so the form asks
`GET /employees/possible-managers` after both are chosen. One name is chosen for HR, two or more HR has to choose, and an
owner has no field. The rule itself is only in the backend. After adding, the list shows the new code and who moved to the
new person, in a message that stays until HR closes it.

**Change position** (`change-position`), for a promotion or a step down: one dialog with two steps. Choosing a job title asks
`GET /employees/{id}/position-change`, which saves nothing. It shows who the person will report to, the people under them today,
and who moves to them. Where one name fits there is nothing to choose. Save sends a manager for everybody on the
screen, also where there was no choice, so the server refuses what HR never saw. After a 400, 409 or 422 the dialog asks for the
plan again, and keeps the choices that still fit. The Edit form only has titles of the same position.

**Leaving and coming back** (`employee-leaving`, `employee-returning`): Deactivate asks `GET /employees/{id}/leaving` first and
Activate asks `GET /employees/{id}/returning`. Both save nothing, and show who gets another manager. The date is today or before,
by the day of this computer; the server checks it again. After a 400, 409 or 422 the dialog asks again and keeps what still fits.
The owner has no such button, and HR people have none on their own row (`AuthService.employeeId`, from the access token). The login
closes together with leaving, and stays disabled after coming back until the system admin enables it. The list shows the active
people first; the status filter finds who left.

**Transfer** (`employee-transfer`), to another department, also of another company: the company and the job title of today are chosen
already, and the department of today is not in the list. The department and the job title together ask `GET /employees/{id}/transfer`,
which saves nothing. The people under the person stay in the old department, so each gets another manager there. The new department
gives a new code; the old ones (`oldCodes`) are under it in the list, and the search finds them. The login does not change.

**Somebody was faster**: a 409 of Edit, Change position, Transfer or Deactivate can mean that the person has just moved. The dialog
keeps the message and emits `outdated`. The list loads again, and an open dialog then shows the new department and code.

`manager-field` ("Reports to") and `report-choices` (a manager for each person under them) are shared by these dialogs and
Change position. The message above the list (`done`) is one for all five changes.

**Teams** (`features/teams`): the manager and the supervisors of a department see its teams and make them. A member sees only the teams they
are in, without buttons. The login role gives nothing here, not even HrAdmin. `canEdit` of each team draws the buttons. "Add team" has no
team yet, so the list asks `GET /me/profile` if the person leads a department. The page can come and go during the day: the bell asks for
`GET /me/access` again after every new message, such as "You joined a team".
The form only makes the team; its page shows the next steps: people, the Key Person, activate. An active team can lose its Key Person,
and then the page says so and a member is chosen in the same table. A message in the bell with the page `teams` opens `/teams/<id>`, also when that page is
open already: then the page loads again. After a 404, 409 or 422 the team loads again, because somebody was faster. Edit has the names and
the description. "Remove from team" is not there for the Key Person of an active team: the menu says to choose another one first. "Close team"
asks for the reason; everybody leaves the team. Not active with `deactivatedAt` is a closed team, without it a new one. A closed team is opened again with the
steps of a new team and the same `/activate`. A member does not see a closed team.

**Work domains** (`features/work-domains`): a department that offers a service, such as IT. Only the system admin adds one (`canAddWorkDomains`) and changes
its switches (`canEdit`). The manager of the department also gives the roles (`canEditStaff`), and the setup admin only reads. The list has no pages
and no filters, because the server sends every row that the person may see. Every new department is closed, and its page shows what it still needs. Statuses,
priorities and categories say "comes later" (`COMES_LATER` in `work-domain-page.ts`), and there is no button to open it: both come with the next story of the
backend. The form fills the code and the names of the chosen department, and never replaces what the admin typed. A code that does not fit in a
ticket number shows its error at once. In the API the setup admin is the role `Admin`; the screen always says "Setup admin". A message in the bell with the page
`work-domains` opens `/work-domains/<id>`, as for a team.

**A login for an employee** (`features/users`): `employee-picker` searches in the active people without a login. It is a
search and not a dropdown, because at the first setup that is everybody. The form fills the email of the chosen employee,
because the server does not, and never replaces one that the admin typed. After a 409 or 422 the picker loads again:
another admin may have been faster. When admins link their own login, the page asks for `GET /me/access` again.

**Change roles** (`change-roles`): `PUT /users/{id}/roles` takes ALL the roles, so a role that is left out is taken away. The
form sends Employee exactly when the login has an employee, and only shows that role. Admins who take the role from
themselves are asked first, and then go to their profile, because they can't load the list any more.

**Reset password** (`reset-password`): the admin types it and passes it on, the system sends it to nobody. The message with
what to say stays until the admin closes it, as for a new login (`passOn`), and never shows the password. Admins have no such
button on their own row: they use Change password. `password-field` has the field and its rules for both forms.

**Disable and enable a login** (a row of `users`): disabling asks first, enabling does not. "Unlock now" on a locked login sends
the same enable. Admins have no Disable on their own row. The answer replaces only that row, so it stays in its place.

**The dashboard** (`features/dashboard`): the page draws every part that is not null, and never checks a role or a position.
Each part is one `<app-folder>`: a white card with its name at the top. Only the dashboard looks like this.
`company-numbers` is for HR and for an owner, `people-part` for a department and for a team, and `figures` is the line of numbers on top.
The sum over companies is made on the screen. The choice of a company changes everything in its folder: the numbers, the charts and
the table. `peopleTree()` puts everybody under their manager, and nobody disappears when the manager is not in the list. A new story
adds its numbers as a new part.

**Charts** (`features/dashboard/charts`) are plain HTML and CSS, without a library, so they follow the language, the direction and the dark mode:
- Who moved between departments is a small line under Joined and Left in the table, and a list in the department when there is somebody. It is not in Joined and Left.
- `bar-chart` compares sizes, the longest first. `change-chart` shows joined and left at two sides of a line. `share-chart` is one whole and its parts.
- Every number is written next to its bar. The box on hover only adds the share, so nobody needs a mouse to read a chart.
- At most 8 bars; the table below has all of them. A chart that has nothing to compare is not drawn.
- Colours only from `--chart`, `--chart-2` and `--chart-off`. The first two were tested together for people who don't see all colours, in both modes.
- The backend sends only today's numbers and this month, so there is no chart over months. That needs a new endpoint.

**The bell** (`layouts/notification-bell`):
- When the number goes up it asks for `GET /me/access` again, quietly: the message can be "Your job title has changed", and then the
  person has other pages.
- It asks for the number every 20 seconds (`BELL_INTERVAL_MS`), and at once when the tab is seen again. Not while the tab is
  hidden. It lives in the main layout, so it stops at sign-out.
- These requests use `inBackground()`. After a 401 the bell waits for a new access token, from something that the person
  does. If it refreshed by itself, the 3 hours without use would never end.
- Opening the list and a click on a message are acts of the person, so there a refresh is fine.
- A click marks the message as read and opens the page of its `pageKey`, when that page is in `MENU` and the person has it.
- `NEEDS_LOGIN` opens `/users?newLoginFor=<employeeId>`. The page asks for the employee first, because another admin may
  have made the login already. Then it opens "Create login" with the employee chosen, and empties the address.
- `LOGIN_STILL_DISABLED` opens `/users?loginOf=<employeeId>`: the list searches for the code of that employee, and the row has Enable.

**Form page** (copy `change-password`): check the simple rules on the page, show the server's message at the
form, and disable the button while sending. If leaving would lose typed data, add `openFormGuard` to the route.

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

**The idea:** a pale menu, a white bar at the top, and white cards with a thin line on a pale grey page, close to the ERP that the
company knows (Manzuma), with our own sign and drawing. Violet is the one colour for what a person can do. Green, yellow and red only
say how something is.

- **The sign-in page** (`layouts/auth-layout`, also for the change password page) says what the system is, beside the form, on a moving
  picture: `layouts/office-picture`. It is one SVG that moves with CSS (`movement.css`), so there is no video to load. A button stops
  it, and it stands still for who asks the computer for less movement. In the dark mode it is evening.
- The name of the system is `appName` in the word files, and once in `index.html` for the moment before the app starts.
- **The menu** (`layouts/main-layout`, its CSS in `menu.css`) has its own `--menu-...` colours. It closes with the arrow in the header to icons with small names. The lists of
  a module are then beside it, with the mouse or a click. The browser remembers it (`menu` in `localStorage`). Under 900 px it
  lies over the page and a button in the header opens it. The person's name and "Sign out" are at the bottom of it.
- **The bar at the top** says where the person is ("People / Employees"). It comes from `MENU`, so a new page gets it by itself. An open form adds its own name.
  The first letter of the person's name opens their profile.
- Colours, the font and the shared classes are in `src/styles.css`. Use them first. A component gets its own CSS file
  only for layout that no other page needs.
- Violet (`--accent`) is for main buttons, links and the open page of the menu. Yellow (`--note`) is for something new, such as
  "the login is ready", and behind something that waits for somebody (`.attention`), such as "No manager". Red (`--late`) is only for errors and destructive buttons.
- **A status** is a `.pill`: grey for off, `.good` for active or open, `.warn` for locked. The word always says it too, never only the colour.
- **White paper** is `.card`. A table gets its card from `.table-wrap`, and an error or an empty list from `.state`.
  A part of a page has its name as `.section-title`, or as an `h2` in a `.page-head`, with a short violet line under it.
- One font, IBM Plex Sans, for English and its Arabic sister for Arabic, in `public/fonts`. Text typed by users gets `dir="auto"`.
- **A list page:** `.page-head` with the title, the number of rows and one main button. Then the search, the
  statuses as buttons (`<app-list-filters>`), and the table in its card. A click on a name opens the row: its page, or else its form. No text that explains the page.
- **The button of a row is always in sight.** A table fits a laptop of 1280 px without sliding sideways, so put a detail as a
  `.second` line under another one before you add a column. Every row has one
  button that opens Edit, Deactivate and the others (`<app-row-menu>`): three dots, and the word Actions when the mouse or the keyboard reaches the row. `td.actions` also sticks to the right side, for smaller screens.
- **Names:** `<app-names [of]="row" />` shows both names of a row. The one in the language of the screen comes first, and the other
  is at the other end of the same line, like a letterhead. When there is no room for that (employees), `below` puts it under the first.
- **A row that is not active** gets the class `off` and turns grey.
- **The page of one row** (a team, a department) has the link `.back`, and then the same `.page-head` as a list. Every page in the menu
  has the name of the menu as its title.
- **A form** opens as a page (`<app-form-page>`): the arrow back, the name, "Not saved yet", and Cancel and Save at the top. The
  fields are in cards (`.card.part`) with a name, in two columns (`.fields`; `.whole` takes both). Edit also has Deactivate or Activate (`headButton`).
- A small task for one row opens in a panel at the side (`<app-modal>`). A question opens in the middle (`<app-modal small>`), and
  only `ConfirmService` does that.
- A page with a new address gets `title: titleOf('<key>')` in its route, for the browser tab. The key is in `titles` of the two word files.

**Arabic and English.** The button in the header, and above the sign-in form, changes the whole page at once without a reload.

- Every word on the screen is in `core/i18n/en.ts` and `core/i18n/ar.ts`, never in a template. A component has
  `readonly t = texts;` and writes `{{ t().section.key }}`. A key that is missing in Arabic stops the build.
- A text with a value in it is a function in the word files. Mark the value there with `inEnglish`, `inArabic` or `bold` from
  `marks.ts`, so a name in the other language does not turn the sentence around. A text with bold needs `<app-rich-text>`.
- **The backend writes its messages only in English.** `server-ar.ts` has the Arabic of each one, and `errorText()` uses it. A
  new or changed message in the backend needs a line there. Without it the person still sees the message, in English.
- For the same reason the names inside another row, such as the department of an employee, stay in English: the
  backend sends only `...Name` there. `nameOf(row)` takes the Arabic name where the backend sends one.
- Dates: `dateText()`, not the date pipe. Arabic uses the numbers 1 2 3.
- **Right to left:** write `margin-inline-start`, `inset-inline-end` and `text-align: start`, never left and right. Codes, emails and
  passwords get `dir="ltr"`.
- The first time, the page is Arabic when the browser is in Arabic, otherwise English. The choice stays in the browser
  (`localStorage`), because the backend has no place for it. A script in `index.html` sets it before the page is drawn.

**Dark mode.** The button next to the language. The first time it follows the computer.

- The colours are variables in `src/styles.css`, and `:root[data-theme='dark']` has the dark ones. Never write a colour in a
  component: it would be right in only one of the two. White words on violet and the picture of the sign-in page are the exceptions.
- `--accent` has white text on it. Words in violet are `--accent-ink`, because `--accent` is too dark on a dark page. Red has the
  same pair: `--late` behind white words, `--late-ink` for red words.

**Words.** Write as you would say it to a colleague.

- Buttons say what happens: "Add employee". Not "Submit" or "OK". The other button of a question says what stays:
  "Keep active".
- An error says what happened, then what to do. "Couldn't load the branches", not "The branches could not be loaded".
- A hint only where people really get stuck. Say it once and short.
- Normal sentence capitals, no all-caps labels.

## 9. Add a new module

Only after its endpoints are finished in the backend. Read the real controller first. Example: Assets.

1. **Model:** `core/models/asset.model.ts`, with the shapes that the endpoint really returns
2. **Endpoints:** an `assets` block in `core/api/api-endpoints.ts`
3. **Service:** `core/services/asset.service.ts`
4. **Pages:** `features/assets/asset-list/` and so on
5. **Routes:** `features/assets/assets.routes.ts`, then one `loadChildren` entry in `app.routes.ts`.
   Put fixed paths (`new`) before paths with an id (`:id`)
6. **Access:** the page's key from the backend's `PageKeys.cs` in `PageKey`, and `pageGuard('<key>')` on its route
7. **Words:** a section in `core/i18n/en.ts` and in `ar.ts`, and the backend's messages in `server-ar.ts`
8. **Navigation:** one line in `MENU` in `layouts/menu.ts`, with the same key, its icon (the lines of a 24 by 24 drawing), and its word in `menu` of the word files. The bell then opens the page too

## 10. The backend today

Read from `AuthController.cs` on 2026-12-28, and from `MeController.cs`, `UsersController.cs` the four HR
controllers and `EmployeesController.cs` on 2026-12-29 (`EmployeesController.cs` again on 2026-12-30, on `feature/0018-hr-employee-leaves`, and `UsersController.cs` again after `feature/0015-login-disable`),
and from `NotificationsController.cs` on branch `feature/0012-notifications`. All paths start with `/api/v1`.

| Request | Body | Success |
|---|---|---|
| `POST /auth/login` | `{ userNameOrEmail, password }` | `LoginResponse`, and the cookie |
| `POST /auth/refresh` | none | `LoginResponse`, and a new cookie |
| `POST /auth/logout` | none | 204, and the cookie is deleted |
| `POST /auth/change-password` | `{ currentPassword, newPassword, confirmPassword }` | `LoginResponse`, and a new cookie |
| `GET /me/access` | none | `MyAccess`: `userName`, `displayName`, `roles`, `pages`, `homePage` |
| `GET /dashboard` | none | `Dashboard`: only the parts of this person, null for the others. From the contract of DB-01 (2026-12-30), not from the controller |
| `GET /dashboard/departments/{id}` | none | `DepartmentPeople`. 404: not there, or not for this person |
| `GET /me/profile` | none | `MyProfile`: `positionLevel`, or null for a login without an employee. It never decides who can open a page |
| `GET /users` | in the address: `search`, `isActive`, `page`, `pageSize`. `isActive=false` gives the disabled ones, and a locked login is still active | `PagedResult<User>` |
| `POST /users` | `{ employeeId, userName, email, password }` | `User`, with the role Employee. 422: the employee has a login or is not active |
| `PUT /users/{id}/employee` | `{ employeeId }` | `User`, with the role Employee added |
| `PUT /users/{id}/roles` | `{ roles }`: all of them | `User`. 422: the last system admin, or Employee does not fit the employee record |
| `POST /users/{id}/reset-password` | `{ password }` | `User`, with `mustChangePassword`. 422: their own login |
| `POST /users/{id}/disable`, `/enable` | none | `User`. 422: their own login, the last system admin, or an employee who is not active |
| `GET /me/notifications/unread-count` | none | a number |
| `GET /me/notifications` | in the address: `unreadOnly`, `page`, `pageSize` | `PagedResult<UserNotification>`, the newest first |
| `POST /me/notifications/{id}/read`, `/me/notifications/read-all` | none | 204 |
| `GET /employees/{id}` | none | `Employee` |
| `POST /users/hr-admin` | `{ userName, email, password }` | `User`, with the role HrAdmin |
| `GET /companies`, `/branches`, `/departments`, `/job-titles` | in the address: `search`, `isActive`, `page`, `pageSize` (at most 100). Branches and departments: also `companyId`. Departments: also `branchId` | `PagedResult<T>` |
| `POST` the same address, `PUT .../{id}` | the fields of the form. A PUT saves a missing field as empty | the row |
| `GET /employees` | in the address: as above, with `companyId`, `departmentId` and `hasLogin` | `PagedResult<Employee>` |
| `GET /employees/possible-managers` | in the address: `departmentId`, `jobTitleId` | `PossibleManager[]`. 422: the company has no owner yet |
| `POST /employees` | `{ departmentId, jobTitleId, nameEn, nameAr, email, hireDate, managerEmployeeId }` | `{ employee, movedEmployees }`. 409: a second owner. 422: the department has a manager already |
| `PUT /employees/{id}` | the same without `departmentId`. Only a job title of the same position | `Employee` |
| `GET /employees/{id}/position-change` | in the address: `jobTitleId` | `PositionChange`. 422: a rule forbids it |
| `PUT /employees/{id}/position` | `{ jobTitleId, managerEmployeeId, reports }` | `{ employee, movedEmployees }`. 409: the people under them changed |
| `GET /employees/{id}/transfer` | in the address: `departmentId`, `jobTitleId` | `PositionChange`. 422: a rule forbids it |
| `POST /employees/{id}/transfer` | `{ departmentId, jobTitleId, transferredOn, managerEmployeeId, reports }` | `{ employee, movedEmployees }`. 409: the people under them changed, or the person has just moved |
| `GET /employees/{id}/leaving` | none | `{ reports }`. 422: the owner, yourself, or not active |
| `POST /employees/{id}/deactivate` | `{ leftOn, reports }` | `{ employee, movedEmployees }`. 409: the people under them changed |
| `GET /employees/{id}/returning` | none | `{ leftOn, positionLevel, possibleManagers, waitingEmployees }`. 422: the department has a manager, or the department or job title is not active |
| `POST /employees/{id}/activate` | `{ returnedOn, managerEmployeeId }` | `{ employee, movedEmployees }` |
| `POST .../{id}/activate`, `.../{id}/deactivate` of the other four lists | none | the row |

- `GET /teams` takes `search`, `isActive`, `page` and `pageSize`. Who sees which teams is from `feature/0026-own-teams`:

| Request | Body | Success |
|---|---|---|
| `GET /teams` | none | `PagedResult<Team>`. All of the department for those who lead it, for a member only their own. 403 for everybody else |
| `GET /teams/{id}` | none | `TeamDetails`, with `members`. 404: not there, or not for this person |
| `GET /teams/{id}/possible-members` | none | `PossibleMember[]`. 403 for a member |
| `POST /teams` | `{ nameEn, nameAr, description }` | `TeamDetails`, not active. 409: an active team of the department has the name |
| `POST /teams/{id}/members` | `{ employeeIds }`, at most 100 | `TeamDetails`. 409: in the team already. 422: does not fit |
| `PUT /teams/{id}/key-person` | `{ employeeId }`: a member | `TeamDetails`. 422: not a member |
| `POST /teams/{id}/activate` | none | `TeamDetails`. Also for a closed team. 409: the name is taken. 422: no Key Person |
| `PUT /teams/{id}` | `{ nameEn, nameAr, description, rowVersion }`: all four, `rowVersion` as it came with the team | `TeamDetails`, with a new `rowVersion`. 409 with the code `CHANGED_BY_SOMEBODY_ELSE`: somebody else saved it first (`feature/0025-teams-conflict`). 409 without a code: the name is taken. This and the next two are from `feature/0023-teams-edit` |
| `POST /teams/{id}/members/{employeeId}/remove` | none | `TeamDetails`. 409: not in the team any more. 422: the Key Person of an active team |
| `POST /teams/{id}/deactivate` | `{ reason }`, at most 500 | `TeamDetails`, without members. 409: not active |

- Work domains, read from `WorkDomainsController.cs` on 2027-01-02, on `feature/0024-work-domains`:

| Request | Body | Success |
|---|---|---|
| `GET /work-domains` | none | `WorkDomain[]`, without pages. All of them for the system admin, their own for the manager and the setup admin. 403 for everybody else |
| `GET /work-domains/{id}` | none | `WorkDomainDetails`, with `staff` and `checklist`. 404: not there, or not for this person |
| `POST /work-domains` | `{ departmentId, code, nameEn, nameAr }` and the six switches | `WorkDomainDetails`, closed. Only the system admin. 409: added already, or the code is taken. 422: not active |
| `PUT /work-domains/{id}` | the same without `departmentId` and `code` | `WorkDomainDetails`. Only the system admin |
| `GET /work-domains/{id}/possible-staff` | none | `PossibleStaff[]`: the active employees of the department |
| `POST /work-domains/{id}/staff` | `{ employeeId, role }` | `WorkDomainDetails`. 409: has this role already. 422: not of this department |
| `POST /work-domains/{id}/staff/{staffId}/end` | none | `WorkDomainDetails`. 409: ended already. 422: the last setup admin of an open department |

- Nothing is deleted, only deactivated. 422 says what still uses the row, and 409 that the code or the name is taken.
- A branch and a department never move to another company, so their PUT has no `companyId`.
- Success is `{ success, message, data }`. A refusal is `{ success, message, code, errors }`.
- **No CORS.** The cookie is `SameSite=Strict`, so the page and the API must have one address. In development
  `proxy.conf.json` passes `/api` to `https://localhost:7204`.
