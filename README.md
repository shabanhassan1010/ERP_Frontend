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

## Sign in

1. Start `ErpSystem.API` with the **https** profile. It must answer at `https://localhost:7204`.
2. Run `npm start` and open `http://localhost:4200`. `proxy.conf.json` passes `/api` to the API, so no CORS is needed.

The app has only the pages whose endpoints are finished: sign in, change password, profile,
people and departments (companies, branches, departments, job titles, employees), and users and logins (create an HR login).
The menu shows a page only when it is built **and** the server says that the person may open it.
