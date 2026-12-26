# NFM Business Management System

MERN app for NFM (commercial kitchen equipment, chillers and AC), Kamburugamuwa, Matara.

## What you need

- Node.js 20 or newer
- A MongoDB Atlas database

## Set up (first time only)

1. Copy `backend/.env.example` to `backend/.env` and fill in:
   - `MONGO_URI`: your Atlas connection link
   - `PORT`: 5000
   - `ADMIN_PASSWORD`: the Owner code. Use a long one; it also protects sign-ins.
2. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to `http://localhost:5000`.
3. Install:

   ```powershell
   cd backend
   npm install
   cd ..\frontend
   npm install
   ```

## Run

Backend (first PowerShell window):

```powershell
cd backend
npm run dev
```

Frontend (second PowerShell window):

```powershell
cd frontend
npm run dev
```

Open http://localhost:5173

## Test

```powershell
cd backend
npm test
```

The tests use a temporary database on your computer, not Atlas. The first run downloads it (under 1 GB).

## Built so far

Step 1: landing page, sign up and sign in, roles, customers, tasks, income and expenses.
