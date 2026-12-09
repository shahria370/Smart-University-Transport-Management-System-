/**
 * seatBooking.js
 * Seat-booking domain rules kept separately from HTTP routing.
 * The controller remains responsible for database transactions.
 */

export const BOOKING_WINDOW_DAYS = 14;

export function normalizeSeatNumber(value) {
  const seat = Number(value);
  return Number.isInteger(seat) ? seat : null;
}

export function validateSeatNumber(seat, capacity) {
  const seatNo = normalizeSeatNumber(seat);
  if (!seatNo || seatNo < 1 || seatNo > Number(capacity)) {
    return { ok: false, message: `Pick a seat between 1 and ${capacity}` };
  }
  return { ok: true, seatNo };
}

export function validateStopPair(pickup, dropoff) {
  if (!pickup || !dropoff || Number(pickup) === Number(dropoff)) {
    return { ok: false, message: 'Choose different pickup and drop-off stops' };
  }
  return { ok: true };
}
