import { Armchair } from 'lucide-react';

/**
 * seatBooking.jsx
 * Reusable seat-map presentation component for the student booking workflow.
 */
export function SeatBookingMap({ capacity = 40, taken = [], selected, onSelect }) {
  const occupied = new Set((taken || []).map(Number));
  return (
    <div className="seat-map" aria-label="Bus seat map">
      {Array.from({ length: Number(capacity) }, (_, i) => i + 1).map((seat) => {
        const isTaken = occupied.has(seat);
        const isSelected = Number(selected) === seat;
        return (
          <button
            key={seat}
            type="button"
            className={`seat ${isTaken ? 'taken' : ''} ${isSelected ? 'selected' : ''}`}
            disabled={isTaken}
            onClick={() => onSelect?.(seat)}
            aria-label={`Seat ${seat}${isTaken ? ', occupied' : isSelected ? ', selected' : ', available'}`}
            title={isTaken ? 'Occupied' : `Seat ${seat}`}
          >
            <Armchair size={15} />
            <span>{seat}</span>
          </button>
        );
      })}
    </div>
  );
}
