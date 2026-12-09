# SUTMS Architecture

## Separation of responsibilities

### Student
Input: travel date, schedule, pickup, drop-off, seat.
Output: confirmed/cancelled personal booking.
Cannot: manage other users, buses, routes, faculty requests, or trips.

### Teacher
Input: date, preferred time, destination, passengers, purpose, note.
Output: pending/approved/rejected faculty transport request.
Cannot: book student seats or operate buses.

### Driver
Input: assigned schedule, trip state, delay, reached stops, bus status, GPS location.
Output: trip state, bus status, live location, operational alerts.
Cannot: edit users, schedules, routes, or other drivers.

### Transport Admin
Input: operational management actions.
Output: user/bus/route/schedule/bookings/request decisions and broadcasts.
Can manage operations but cannot act as a student or driver through protected role routes.

### University Authority
Input: filters/view controls only.
Output: oversight reports and live operational visibility.
No create/update/delete operational endpoints are exposed to this role.

## Security layers

1. React route guards improve user experience.
2. Express authentication middleware validates JWT.
3. Express role middleware enforces permissions server-side.
4. MySQL foreign keys preserve relationships.
5. Booking transactions lock the schedule row before seat validation.
6. Demo credentials are repaired by the backend startup helper.
