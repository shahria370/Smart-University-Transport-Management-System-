# Smart University Transport Management System

Standalone React + Node.js/Express + MySQL REST application for university transport.

## Roles
Student, Teacher, Driver, Transport Admin, University Authority.

## Demo accounts
Password for all demo accounts: `Password@123`

- student@diu.edu.bd
- teacher@diu.edu.bd
- driver1@diu.edu.bd
- admin@diu.edu.bd
- authority@diu.edu.bd

## Windows / XAMPP
1. Start MySQL in XAMPP.
2. Open PowerShell in `backend`.
3. Run `npm install` (only needed if node_modules is absent).
4. Open `backend/.env` and set `DB_PASSWORD` to your MySQL/XAMPP root password. Keep `DB_NAME=smart_university_transport` unchanged.
5. Run `npm run db:setup` for the initial database seed. This recreates the `smart_university_transport` database. Do this only when you intentionally want to reset the demo database.
6. Run `npm start`.
7. Open another terminal in `frontend` and run `npm install` if needed, then `npm run dev`.
8. Open `http://localhost:5173`.
9. With the backend running, `cd backend` and run `npm run smoke` to verify health, demo logins and dashboard APIs.

### Easiest Windows setup
- First time only: double-click `FIRST-TIME-SETUP.bat` after starting MySQL in XAMPP.
- After setup: double-click `START-ALL.bat` to open backend and frontend automatically.
- If you prefer PowerShell, use the commands above exactly inside the correct folders. Do not type JavaScript `import ...` lines directly into PowerShell.

### Login / logout
- All demo accounts use `Password@123`.
- The login page includes **Use** and **Login** buttons for every demo role.
- Logout clears the local authentication token and returns the protected app to the login screen.
- If an expired/invalid token is detected, the app automatically clears it and sends the user back to `/login`.

If `mysql` is not in PATH, use XAMPP Shell or `C:\xampp\mysql\bin\mysql.exe`.

## Live map testing
- Log in as `driver1@diu.edu.bd`.
- Open **My trip** and start a scheduled trip.
- Click **Demo drive along the route**. The backend receives simulated coordinates and the Live map polls every 5 seconds.
- On a phone, use **Share my GPS** to send browser GPS coordinates instead.
- Students/teachers/admin/authority can open **Live map** and click a bus to center the map.
- Open **Routes** and click a route or stop to focus the interactive Bangladesh map. Stop popups include an external map-location action.

## Features
Bus 1-10, multi-bus driver assignments, seat booking, routes/stops, schedules, live bus status, GPS/demo tracking, admin controls, teacher requests, authority oversight, search/filter, notifications, responsive dashboards, Leaflet/OpenStreetMap maps, role-based permissions and REST APIs.

## Important
The project is completely standalone and contains only university transport functionality.
