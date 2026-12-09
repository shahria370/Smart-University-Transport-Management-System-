# Smart University Transport — Backend

Node.js + Express + MySQL REST API.

## Structure

```text
backend/
├─ database/             MySQL schema owned by the backend
├─ scripts/              database setup + demo seed
├─ src/
│  ├─ config/             database connection
│  ├─ controllers/        feature business logic
│  ├─ middleware/         auth + role authorization + errors
│  ├─ routes/              feature API routes
│  └─ utils/               shared helpers
└─ server.js              API entry point
```

## Setup

1. Copy `.env.example` to `.env` and configure MySQL.
2. Run `npm install`.
3. Run `npm run db:setup`.
4. Run `npm run dev`.

The database schema is bundled at `backend/database/schema.sql` so the backend is self-contained.


## Demo login fix

The backend automatically verifies the five demo accounts when it starts. All use `Password@123`. If the database tables do not exist yet, run `npm run db:setup` once, then restart the backend. If you previously created the demo users with another password, restarting the backend now resets only these five demo accounts to the demo password.


## Demo login reliability
The five demo accounts all use `Password@123`. On startup the API verifies/repairs these demo hashes. If the database is completely empty, the server performs the first-time `db:setup` automatically.
