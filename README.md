# DecisionLog

DecisionLog is a web app where a team records its technical decisions. An example is "why we picked MongoDB over Postgres". Decisions can be linked, replaced and searched later. It is a lightweight version of Architecture Decision Records.

## Features

- Register and log in. There are two roles: member and admin.
- Record a decision with context, options (pros and cons), the final choice, rationale and tags.
- Status flow: proposed to accepted or rejected, then accepted to superseded.
- Only an admin can accept a decision.
- Only the author or an admin can edit or delete it.
- Replace an old decision with a new one. Circular chains are blocked.
- See related decisions. Linking them is done through the API.
- Search by text. Filter by status and tag. Sort and page through results.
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
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| GET | `/api/decisions` | List, search and filter |
| POST | `/api/decisions` | Create |
| GET, PUT, DELETE | `/api/decisions/:id` | Read, edit, delete |
| PATCH | `/api/decisions/:id/status` | Change status |
| POST | `/api/decisions/:id/supersede` | Replace with another decision |
| POST | `/api/decisions/:id/relate` | Link two decisions |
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

This command makes a random secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`client/.env` has one variable, `VITE_API_URL`. The default is `http://localhost:5001/api`.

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

Register in the app. Then run this and refresh the page:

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

_Paste your notes here._

## Where I used Code0

_Paste your notes here. Add 3 to 5 tasks._

### Task 1: _title_

- **What I asked:**
- **What Code0 did:**
- **What I checked or changed:**

### Task 2: _title_

- **What I asked:**
- **What Code0 did:**
- **What I checked or changed:**

### Task 3: _title_

- **What I asked:**
- **What Code0 did:**
- **What I checked or changed:**

## Known limitations

- No real-time updates. Refresh the page to see other people's changes.
- No notifications.
- Text search is basic. It matches whole words in the title, context and tags.
- The timeline is simple. It is a list grouped by month.
