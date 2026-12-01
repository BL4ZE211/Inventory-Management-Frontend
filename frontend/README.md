# Inventory Management Frontend

A browser-based inventory operations console for managing products, categories, stock levels, team accounts, and user profiles. The frontend is built with React and TypeScript and communicates with a backend over the `/api/v1` REST API.

## Features

- Sign in with email and password; authenticated requests use a Bearer token.
- Browse and search products by name or SKU, filter by category, and manage catalog entries.
- View inventory summaries, stock valuation, low-stock and out-of-stock alerts, and recent movements.
- Record stock-in, stock-out, and stock-adjustment events with reasons and movement history.
- View categories and create categories as a manager or admin.
- Manage users and roles as an admin.
- Update profile details and change passwords.
- Responsive dashboard layout with role-aware navigation.

## Technology

- React 18
- TypeScript
- Vite
- React Router
- Axios
- Tailwind CSS

## Requirements

- Node.js and npm
- The inventory backend API running and reachable by the frontend

## Getting started

From the `frontend` directory:

```bash
npm install
npm run dev
```

Open the URL printed by Vite (by default, `http://localhost:5173`).

The Vite development server proxies requests under `/api` to the backend URL in `frontend/.env` (`VITE_API_URL`, defaulting to `http://localhost:8000`). Update this value to match your local backend and restart the Vite server.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Build the frontend for production. |
| `npm run preview` | Serve the generated production build locally. |

The production build is written to `dist/`. In production, configure your web server to route `/api` requests to the backend; the development proxy is not included in the production build.

For Vercel deployments, keep the project root set to this `frontend` directory. The included `vercel.json` rewrites direct route requests to `index.html`, so React Router routes continue to work when refreshed.

## Application routes

| Route | Description | Access |
| --- | --- | --- |
| `/login` | Sign-in form | Signed-out users |
| `/dashboard` | Inventory overview and stock health | Admin and manager |
| `/dashboard/products` | Product search and catalog management | Signed-in users; create/edit for managers and admins, archive for admins |
| `/dashboard/categories` | Browse categories and add categories | Signed-in users; creation for managers and admins |
| `/dashboard/inventory` | Record stock movements and view movement history | Signed-in users; all-movements view for managers and admins |
| `/dashboard/users` | Register and edit team accounts | Admin |
| `/dashboard/profile` | Update profile details and password | Signed-in users |

Staff users are directed to the products page when opening the dashboard root. Route and UI access rules improve navigation and user experience; the backend must enforce authorization for protected API operations.

## API

The frontend calls the API using the relative base path `/api/v1`. The expected backend endpoints include authentication, users, categories, products, and inventory movements. See [API_ENDPOINTS_SCHEMA.md](./API_ENDPOINTS_SCHEMA.md) for request/response shapes, roles, and the complete endpoint reference.

An Authorization Bearer token is attached automatically when a token is present in browser local storage. The app validates it on startup and redirects to sign-in when authentication validation fails.

## Project structure

```text
src/
  App.tsx                 Routes, authentication/role guards, and error boundary
  api.ts                  API client and endpoint functions
  main.tsx                React entry point
  context/
    AuthContext.tsx       Authentication state and user profile details
  components/
    Icons.tsx             Shared navigation and interface icons
  pages/
    LoginPage.tsx
    Dashboard.tsx
    OverviewPage.tsx
    ProductsPage.tsx
    CategoriesPage.tsx
    InventoryPage.tsx
    UsersPage.tsx
    ProfilePage.tsx
```
