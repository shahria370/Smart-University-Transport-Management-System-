# Smart University Transport Management System — Final Build Notes

This build is based on the supplied Smart University Transport project archive and keeps the existing React + Express + MySQL architecture.

## Included
- Role-based workspaces: Student, Teacher, Driver, Transport Admin, University Authority.
- Demo accounts with password `Password@123`.
- Bus fleet: Bus 1–10.
- Multiple buses can be assigned to the same driver.
- Seat booking with pickup/drop-off stops and seat availability.
- Routes and schedules stored in MySQL.
- Live bus tracking with 5-second refresh.
- Driver trip start/status/location controls.
- Interactive Bangladesh/DIU route maps using Leaflet + OpenStreetMap.
- DIU pickup/drop-off location map with dropdown/chips and Google Maps links.
- Route stop maps and searchable route list.
- Admin bus/user/booking/faculty request controls.
- Teacher transport requests.
- Authority read-only oversight.
- Responsive layout for desktop, iPad, Android and iPhone.
- Automatic database creation, demo-user repair, schema compatibility repair, and transport-data seeding on backend startup.

## Important database behavior
The backend no longer depends on a root-level `database/schema.sql`. The canonical schema is:

`backend/database/schema.sql`

On first start the backend creates the configured database and runs the setup script. On later starts it checks the existing database and repairs/ensures the transport demo data without dropping the database.

## Maps
The live map and route pages use OpenStreetMap tiles. Internet access is required in the browser for live map tiles. GPS sharing from a driver requires browser geolocation permission and normally HTTPS (localhost is allowed by modern browsers).

## Windows quick start
1. Start MySQL from XAMPP.
2. Double-click `START-BACKEND.bat`.
3. Double-click `START-FRONTEND.bat`.
4. Open the Vite URL shown by the frontend.
5. Use any demo login listed in `START-HERE-WINDOWS.md`.

If dependencies are not installed, the `.bat` files run `npm install` automatically.
