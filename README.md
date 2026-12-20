# DecisionLog

DecisionLog is a web app where a team records its technical decisions. An example is "why we picked MongoDB over Postgres". Decisions can be linked, replaced and searched later. It is a lightweight version of Architecture Decision Records.

## Features

- Log in. There are two roles: member and admin. Sign-up is closed unless the server turns it on.
- Forgot your password? Ask for a reset link by email. The link works once and expires in 60 minutes, and changing the password signs out every earlier login.
- Forms are checked in the browser and again on the server. Text, options, pros and cons, and tags all have size limits.
- Every decision gets a permanent number (`ADR-007`) from the server. The person who accepts or rejects it is recorded as the reviewer.
- Record a decision with context, options (pros and cons), the final choice, rationale and tags.
- Status flow: proposed to accepted or rejected, then accepted to superseded.
- Only an admin can accept a decision.
- Only the author or an admin can edit or delete it, and only until it is accepted. After that only its tags can change. To change it, supersede it with a new decision.
- An admin cannot accept their own decision while another admin exists.
- Replace an old decision with a new one. Circular chains are blocked.
- See related decisions. Linking them is done through the API.
- Search by title, context, tag, author or ADR number. Filter by status. Results come 10 to a page from the server.
- A timeline grouped by month that shows which decision replaced which.

## Technologies

| Part | Tools |
|---|---|
| Database | MongoDB, Mongoose |
| Server | Node.js, Express, express-validator, JWT, bcrypt |
| Client | React, Vite, react-router-dom, axios, plain CSS |
| Tests | Jest, Supertest |

## Architecture

The React client calls a REST API. The API stores data in MongoDB.

```
React (client)  --HTTP + JWT-->  Express API (server)  -->  MongoDB
```

A request on the server goes through these steps:

```
route -> middleware (login check, validation) -> controller -> service or model
```

Any error ends up in one error handler. Errors always look like this:

```json
{ "success": false, "message": "...", "errors": [] }
```

Folders:

```
server/src/
  config/       database connection
  models/       User and Decision
  controllers/  request handling
  services/     supersede, relate and delete logic
  routes/       URL definitions
  middleware/   auth, validation, errors
  utils/        status rules, permissions, helpers
server/tests/   API tests

client/src/
  pages/        one file per screen
  components/   reusable UI parts
  context/      logged-in user and messages
  services/     API calls
  hooks/        debounce
  utils/        button permissions, date formats
```

### API

All decision routes need a login token.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/auth/config` | Whether sign-up is open |
| POST | `/api/auth/register` | Create an account (403 unless sign-up is on) |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/forgot-password` | Email a reset link. The answer is the same whether or not the email has an account. |
| POST | `/api/auth/reset-password` | Set a new password with the emailed token. It works once and expires in 60 minutes. |
| GET | `/api/auth/me` | Current user |
| GET | `/api/decisions` | List, search, filter and page |
| GET | `/api/decisions/stats` | Counts by status and the next ADR number |
| POST | `/api/decisions` | Create |
| GET, PUT, DELETE | `/api/decisions/:id` | Read, edit, delete |
| PATCH | `/api/decisions/:id/status` | Change status |
| POST | `/api/decisions/:id/supersede` | Replace with another decision |
| POST | `/api/decisions/:id/relate` | Link two decisions |
| DELETE | `/api/decisions/:id/relate/:otherId` | Remove the link between two decisions |
| GET | `/api/health` | Check the server is up |

## Setup and installation

You need Node.js 22.12 or newer and MongoDB (local or Atlas).

```bash
git clone <repository-url>
cd <repository-folder>

cd server
npm install
cp .env.example .env

cd ../client
npm install
cp .env.example .env
```

Fill in `server/.env`:

| Variable | Meaning |
|---|---|
| `PORT` | Server port. Default is 5001. |
| `MONGO_URI` | Your database. |
| `JWT_SECRET` | A long random string. |
| `JWT_EXPIRES_IN` | How long a login lasts, for example `1d`. |
| `MONGO_URI_TEST` | Test database. The name must end in `_test`. |
| `ALLOW_SIGNUP` | `true` lets anyone create an account. Anything else, or leaving it out, closes sign-up. |
| `AUTH_RATE_LIMIT_MAX` | Wrong passwords (and sign-up attempts) allowed per address in 15 minutes. Default 10. |
| `API_RATE_LIMIT_MAX` | Requests allowed per address in 15 minutes. Default 1000. |
| `CLIENT_URL` | Where the app runs. The reset link in the email starts with it. Default `http://localhost:5173`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | The mail server that sends reset emails. Port 465 uses TLS from the start, and any other port starts with STARTTLS. Without `SMTP_HOST` nothing is sent. In development the email is printed in the terminal, so the link can be copied from there. In production the reset is refused. |
| `MAIL_FROM` | The sender, for example `DecisionLog <you@gmail.com>`. |
| `TRUST_PROXY` | How many proxies sit in front of the server. Set it when you deploy behind one, or everyone shares one address and is limited together. Default 0. |

The limits send `429` with a `RateLimit` header. They are kept in memory, so a restart resets them.

This command makes a random secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`client/.env` has one variable, `VITE_API_URL`. The default is `http://localhost:5001/api`.

If your database already has decisions from before ADR numbers existed, number them once:

```bash
cd server
node scripts/backfill-adr.js
```

## How to run it

Start MongoDB first. Then use two terminals.

```bash
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
npm run dev
```

Open `http://localhost:5173`.

### Make an admin

Sign-up is closed by default, so the first account needs it open for a moment. Set `ALLOW_SIGNUP=true` in `server/.env`, restart the server and register in the app. Then run this, refresh the page, and remove the setting again:

```bash
mongosh decisionlog --eval 'db.users.updateOne({email:"you@example.com"},{$set:{role:"admin"}})'
```

With Atlas, change the `role` field in the Atlas web page instead.

### Run the tests

```bash
cd server
npm test
```

The tests delete everything in the test database. They refuse to run unless its name ends in `_test`.

## Screenshots / demo

_Add screenshots or a demo link here._

| Screen | Image |
|---|---|
| Decision list | _to add_ |
| Decision detail | _to add_ |
| New decision form | _to add_ |
| Timeline | _to add_ |

## My experience using AI

I used Code0 on this project. It worked from written plans: I described one step at a time and it built and committed it. Its plan notes are in `.code0/tasks/`, and each of its commits says which plan and task it came from. It built the server, the tests, the first client and the Timeline graph (see the next section).

_Add your own notes here: what worked, what didn't, what you would do differently._

## Where I used Code0

Each task has a plan note in `.code0/tasks/`.

### Task 1: Register, login and JWT

- **What I asked:** Sign-up and login. Hash the passwords, use a JWT for the session, send 409 for a duplicate email and 401 for wrong credentials.
- **What Code0 did:** Wrote the User model and the register, login and get-me routes. Passwords are hashed with bcrypt (plan `6b27ccca9fdaa47ee6534cc8`).
- **What I checked or changed:** `server/tests/auth.test.js` tests all of it.

### Task 2: Decisions, status rules, supersede and links

- **What I asked:** The main feature. Decisions with create, read, update and delete. Status rules where only an admin can accept. Supersede that refuses circular chains. Links that work both ways. A list with search, filters, sort and paging.
- **What Code0 did:** Built the Decision model, the routes, a separate status rules file, and the supersede and link logic (plan `6b27d2aa1e966c2ba1d5fa87`).
- **What I checked or changed:** `status.test.js` tries all 16 status moves and `supersede.test.js` checks the loop cases. Since then decisions got permanent ADR numbers and a reviewer, search moved to the server, and links can be removed.

### Task 3: Tests with a separate database

- **What I asked:** Tests that use their own database so they can't touch real data, wiped between tests. They should cover auth, validation, permissions, status moves, supersede, search and paging.
- **What Code0 did:** Set up Jest and Supertest and wrote the test files. The setup refuses to run unless the database name ends in `_test` (plan `6b27d5e21b66acaa64cf6fcb`).
- **What I checked or changed:** There were about 100 tests at first and there are 160 now, after the later features. All of them pass.

### Task 4: The React client

- **What I asked:** The client: login, a decision list, a detail page that hides the buttons you can't use, a create and edit form, and a Timeline. It should follow the Stitch design in my Downloads folder.
- **What Code0 did:** Built it in three steps. First auth, routing and styles, then the list and detail pages, then the form and Timeline (plan `6b27ded01b66acaa64cf75f6`).
- **What I checked or changed:** It was restyled afterwards to match the Stitch files, using the design's own Tailwind config. Every page now fits phones, and the list pages and searches through the server.

### Task 5: Timeline graph

- **What I asked:** A better Timeline page. An ECharts graph, newest first, with lines for supersede and related links, a different shape for each status, counts you can click to filter, and a plain list underneath for screen readers.
- **What Code0 did:** Built the graph, the status filters and the list (plan `6b27e79d1b66acaa64cf7c67`).
- **What I checked or changed:** On narrow screens the graph is hidden and the list takes over. The graph is capped at the newest 100 decisions, with a note when older ones are hidden.

## Known limitations

- No real-time updates. Refresh the page to see other people's changes.
- No notifications.
- Search matches text inside the title, context, tags, author name and ADR number. It scans the collection, so it would need a text index for very large databases.
- The list has no sort or tag filter in the screen. The API still supports `sort` and `tag`.
- The Timeline graph shows the newest 100 decisions.
- New accounts come from turning `ALLOW_SIGNUP` on for a while. There is no screen for an admin to add people.
- Reset emails need an SMTP server. Without one the link is only printed in the terminal during development.
- Rate limits are in memory and per server, so they reset on restart and are not shared between several servers.
- Phone layouts were checked in an emulator, not on real iOS or Android devices.
