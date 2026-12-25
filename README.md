# ERP Frontend

Angular 21, standalone components and signals.
See [ARCHITECTURE.md](ARCHITECTURE.md) for the structure, the design rules and how to add a module.

## Run it

```bash
npm install
npm start        # http://localhost:4200
npm test
npm run build
```

## Sign in without the backend

In development the app uses sample data, so you can sign in before the backend is ready. Choose a
person on the sign-in page, or type the username with the password `demo`.

| Username | Who | What to try |
|---|---|---|
| `karim` | IT support engineer | Take a ticket from the team queue, move it, comment on it |
| `mona` | Employee in Operations | Open a ticket, close a solved one |
| `salma` | IT manager, administrator | Setup, confidential tickets, projects |

Changes stay in the browser tab. Close the tab to start again with fresh data.

## Connect the real backend

1. Set `useDemoApi: false` in `src/environments/environment.development.ts`.
2. Check `apiUrl` in the same file. It is `https://localhost:7204/api`, the https port of `ErpSystem.API`.
3. Allow `http://localhost:4200` in the CORS settings of the API.

Section 11 of ARCHITECTURE.md lists the endpoints the frontend expects.
