import { LayoutDashboard, Bus, Route as RouteIcon, CalendarClock, Armchair, Ticket, Radar, Bell, UserCircle, Users, ClipboardList, Gauge, FileText, ShieldCheck, Send, ClipboardCheck } from 'lucide-react';

const common = { dashboard: { to: '/', label: 'Home', icon: LayoutDashboard }, notifications: { to: '/notifications', label: 'Alerts', icon: Bell }, profile: { to: '/profile', label: 'Profile', icon: UserCircle } };
const buses = { to: '/buses', label: 'Bus information', icon: Bus };
const routes = { to: '/routes', label: 'Routes', icon: RouteIcon };
const schedules = { to: '/schedules', label: 'Schedules', icon: CalendarClock };
const live = { to: '/tracking', label: 'Live map', icon: Radar };

export const navFor = (role) => {
  switch (role) {
    case 'student':
      return [common.dashboard, { to: '/book', label: 'Book a seat', icon: Armchair }, { to: '/my-bookings', label: 'My bookings', icon: Ticket }, live, schedules, common.notifications, common.profile];
    case 'teacher':
      return [common.dashboard, { to: '/faculty/requests', label: 'Faculty requests', icon: Send }, { to: '/schedules', label: 'Faculty schedules', icon: CalendarClock }, live, common.notifications, common.profile];
    case 'driver':
      return [common.dashboard, { to: '/driver', label: 'Trip control', icon: Gauge }, { to: '/tracking', label: 'Fleet map', icon: Radar }, { to: '/schedules', label: 'My timetable', icon: CalendarClock }, common.notifications, common.profile];
    case 'admin':
      return [common.dashboard, { to: '/admin/users', label: 'User control', icon: Users }, buses, routes, schedules, { to: '/admin/bookings', label: 'Booking control', icon: ClipboardList }, { to: '/admin/faculty-requests', label: 'Faculty request control', icon: ClipboardCheck }, { to: '/notifications', label: 'Broadcast center', icon: Bell }, live, common.profile];
    case 'authority':
      return [common.dashboard, { to: '/authority/oversight', label: 'Oversight report', icon: ShieldCheck }, { to: '/schedules', label: 'Schedule view', icon: CalendarClock }, buses, routes, live, common.notifications, common.profile];
    default:
      return [common.dashboard];
  }
};
