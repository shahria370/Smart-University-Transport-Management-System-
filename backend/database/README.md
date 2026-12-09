# MySQL Database

This folder is the database source of truth for SUTMS.

- `schema.sql` creates the `smart_university_transport` database and all tables.
- `../scripts/setup.js` applies the schema and inserts demo buses, routes, schedules and users.
- `../scripts/ensureDemoUsers.js` repairs/refreshes the five demo login passwords on backend startup.

Demo password for every account:

`Password@123`
