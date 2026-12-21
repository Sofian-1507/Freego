# DecisionLog step 2: add authentication — User model (bcrypt pre-save hook, compare method, select:false password, role), authController (register, login, getMe), authRoutes under /api/auth, JWT with JWT_SECRET/JWT_EXPIRES_IN, 409 duplicate email, 401 wrong credentials, .env.example update, sample Postman requests.

Plan: `6b27ccca9fdaa47ee6534cc8`
Repositories: sofian-1507/freego

## Tasks

- [x] Add register, login and get-me with hashed passwords and JWT

## Commits (20 Dec 2026)

- `39b0ebb` 18:27 Add register, login and get-me with hashed passwords and JWT

---

Written by code0 when the plan was approved. The plan itself lives outside this
repository — see `~/.code0/plans/` — because a plan can span repositories and is
not a source file. This note is the thread back to it.
