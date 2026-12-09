# START HERE — Windows + XAMPP

## 1) MySQL
- Open XAMPP Control Panel.
- Start **MySQL**.
- If `mysql` is not recognized in PowerShell, that is okay. You do not need to add PATH.

## 2) Backend
Open PowerShell:

```powershell
cd C:\path\to\Smart University Transport Management System\backend
npm install
npm run db:setup
npm start
```

The backend should show:

```text
SUTMS API running on http://localhost:5000
```

The server also creates the database if it does not exist, repairs the common old `buses.registration_no` → `buses.bus_number` schema mismatch automatically, and ensures the 10 demo buses, routes, stops and schedules exist.

## 3) Frontend
Open a second PowerShell:

```powershell
cd C:\path\to\Smart University Transport Management System\frontend
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## 4) Demo logins
Password for every demo account:

`Password@123`

- `student@diu.edu.bd`
- `teacher@diu.edu.bd`
- `driver1@diu.edu.bd`
- `admin@diu.edu.bd`
- `authority@diu.edu.bd`

## 5) Live map test
1. Login as `driver1@diu.edu.bd`.
2. Open **My trip**.
3. Start any available trip.
4. Press **Demo drive along the route**.
5. Open **Live Bangladesh bus map** in another browser tab/account.
6. The bus position moves along the route while the map refreshes every 5 seconds.

For real phone GPS, use **Share my GPS** from a secure origin (HTTPS) or a browser context that permits geolocation. The backend accepts latitude, longitude and speed through the driver location API.

## 6) DIU location map
- **Live map** includes DIU pickup/drop-off locations such as Dhanmondi 27, Asad Gate, Mirpur 10, Mirpur 1, Gabtoli, Aminbazar, Mohammadpur, Shyamoli, Uttara, Abdullahpur, Birulia and DIU Permanent Campus.
- Click a marker or choose a location from the dropdown/chips.
- Seat Booking also shows the selected route's pickup/drop-off stops on an interactive map.
- Each location popup has an **Open in Google Maps** link.

## 7) Route map
Open **Routes**. Click any route card to focus the map. Click a stop marker to see the stop details and open the coordinate in an external map.

## 8) API smoke test
With backend running:

```powershell
cd backend
npm run smoke
```

This verifies `/health`, all five demo logins, JWT authentication and `/dashboard` for every role.
