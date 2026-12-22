# HackFusion 2.0: College Admin Platform

A MERN platform for college administration, built at the HackFusion 2.0 hackathon. It has JWT login, five roles (SuperAdmin, Admin, Faculty, Staff, Student) with role-based access on every route, and a student elections module.

## Features

- **Auth**: bcrypt-hashed passwords, JWT (8 h) sent as `Authorization: Bearer <token>`. Self sign-up always creates a Student.
- **Roles**: SuperAdmin can create Admin, Faculty, Staff and Student accounts; Admin can create Faculty, Staff and Student. Only admins can list users or create and close elections. Only students vote.
- **Elections**: create with dates and at least two candidates, list (optionally only open ones), view results, close early.
- **One vote per student per election**: the voter is taken from the token, not the request body, and the vote is a single atomic MongoDB update that only matches if the student isn't already in the voter list. Ten simultaneous requests from one student count as one vote.
- **Queries**: compound indexes on `{isActive, endDate}` (open elections) and `{role, department}` (user listing), unique email index, and list/detail reads use `.lean()` with field projection so voter lists and password hashes are never loaded.

## Run

Backend (needs MongoDB):
```bash
npm install
cp .env.example .env   # then edit it
npm run dev
```

`.env`:
```
MONGO_URI=mongodb://127.0.0.1:27017/college-admin
JWT_SECRET=change-me
SUPERADMIN_EMAIL=admin@college.edu
SUPERADMIN_PASSWORD=change-me-too
```
The first SuperAdmin is created from `SUPERADMIN_EMAIL`/`SUPERADMIN_PASSWORD` if none exists.

Frontend:
```bash
cd frontend
npm install
npm start
```
Set `REACT_APP_API_URL` if the API isn't at `http://localhost:5000/api`.

## API

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/register` | anyone (creates a Student) |
| POST | `/api/auth/login` | anyone |
| GET | `/api/auth/me` | signed in |
| GET, POST | `/api/users` | SuperAdmin, Admin |
| GET | `/api/elections`, `/api/elections/:id` | signed in |
| POST | `/api/elections` | SuperAdmin, Admin |
| PATCH | `/api/elections/:id/close` | SuperAdmin, Admin |
| POST | `/api/elections/:id/vote` | Student |

## Tests

```bash
npm test
```
13 Jest + Supertest tests on an in-memory MongoDB: login and token checks, role permissions, date and candidate validation, one vote per election, concurrent double votes, voting across elections, closed elections, and indexes.
