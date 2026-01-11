# Student Management

## Setup

```bash
npm install
# run migrations
npm run migrate:up

# start API (default http://localhost:3001)
npm run start:api

# (optional frontend)
cd frontend && npm run dev
```

Database migrations:

- `npm run migrate:up`
- `npm run migrate:down`

## Auth & Roles

- Roles: `admin`, `teacher`, `student`.
- Seeded users after migration: `admin@example.com` / `admin123`, `teacher@example.com` / `teacher123`.
- JWT via `Authorization: Bearer <token>`.
- Register student: `POST /api/auth/register`.
- Login: `POST /api/auth/login`.

## Permissions

- Students `/api/students`: admin full CRUD; teacher read-only; student can read only self.
- Subjects `/api/subjects`: list (any auth); create/delete (admin).
- Grades `/api/grades`: create (teacher/admin); `/student/:id` (teacher/admin or that student via `/mine`).
- Backup endpoints `/api/backup/*`: admin only.
