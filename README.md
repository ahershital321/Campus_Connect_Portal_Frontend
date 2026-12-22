# Campus Connect frontend

React and Vite frontend for Campus Connect. The Spring Boot backend runs separately and is not included in this repository.

## Run locally

Install Node.js 22 or later, start the Spring Boot backend on port 9193, then run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. The Vite development server forwards `/api` requests to `http://127.0.0.1:9193`.

If the backend runs on a different address, create `frontend/.env.local` with:

```dotenv
API_TARGET=http://127.0.0.1:9193
```

Restart Vite after changing this setting. Never put database passwords or other secrets in frontend environment files.

## Build

```powershell
npm.cmd run build
npm.cmd run preview
```

The production files are generated in `dist/`. Production deployments need the Spring Boot API available at the same origin under `/api`, or a deployment proxy configured for the API. The local Vite proxy applies during development and preview.
