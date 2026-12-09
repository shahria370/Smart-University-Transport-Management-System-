import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import Buses from './pages/Buses.jsx';
import RoutesPage from './pages/Routes.jsx';
import Schedules from './pages/Schedules.jsx';
import SeatBooking from './pages/SeatBooking.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Tracking from './pages/Tracking.jsx';
import Notifications from './pages/Notifications.jsx';
import DriverTrip from './pages/DriverTrip.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminBookings from './pages/admin/AdminBookings.jsx';
import AdminFacultyRequests from './pages/admin/AdminFacultyRequests.jsx';
import FacultyRequests from './pages/FacultyRequests.jsx';
import AuthorityOversight from './pages/AuthorityOversight.jsx';

/**
 * root.jsx
 * Single frontend route registry. Role boundaries are enforced here and again by the API.
 */
export default function Root() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />

        <Route path="buses" element={<ProtectedRoute roles={['admin', 'authority']}><Buses /></ProtectedRoute>} />
        <Route path="routes" element={<ProtectedRoute roles={['admin', 'authority']}><RoutesPage /></ProtectedRoute>} />
        <Route path="schedules" element={<ProtectedRoute roles={['student', 'teacher', 'driver', 'admin', 'authority']}><Schedules /></ProtectedRoute>} />
        <Route path="tracking" element={<ProtectedRoute roles={['student', 'teacher', 'driver', 'admin', 'authority']}><Tracking /></ProtectedRoute>} />
        <Route path="notifications" element={<Notifications />} />

        <Route path="book" element={<ProtectedRoute roles={['student']}><SeatBooking /></ProtectedRoute>} />
        <Route path="my-bookings" element={<ProtectedRoute roles={['student']}><MyBookings /></ProtectedRoute>} />

        <Route path="driver" element={<ProtectedRoute roles={['driver']}><DriverTrip /></ProtectedRoute>} />
        <Route path="faculty/requests" element={<ProtectedRoute roles={['teacher']}><FacultyRequests /></ProtectedRoute>} />

        <Route path="admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
        <Route path="admin/bookings" element={<ProtectedRoute roles={['admin']}><AdminBookings /></ProtectedRoute>} />
        <Route path="admin/faculty-requests" element={<ProtectedRoute roles={['admin']}><AdminFacultyRequests /></ProtectedRoute>} />

        <Route path="authority/oversight" element={<ProtectedRoute roles={['authority']}><AuthorityOversight /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
    </Routes>
  );
}
