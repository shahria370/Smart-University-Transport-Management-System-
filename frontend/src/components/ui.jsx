import { AnimatePresence, motion } from 'framer-motion';
import { X, Inbox } from 'lucide-react';

export function Modal({ open, title, onClose, children, footer }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div className="modal" role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 320 }}>
            <div className="modal-head">
              <h2>{title}</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            {children}
            {footer && <div className="modal-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="head-actions">{children}</div>}
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, title, children }) {
  return (
    <div className="empty">
      <Icon size={44} />
      <b>{title}</b>
      {children}
    </div>
  );
}

export const Skeletons = ({ n = 3 }) => (
  <div className="grid">{Array.from({ length: n }).map((_, i) => <div key={i} className="skeleton" />)}</div>
);

const TONE = {
  active: 'green', scheduled: 'green', confirmed: 'green', completed: 'green', idle: 'blue', on_trip: 'green', started: 'green', in_progress: 'green',
  delayed: 'amber', maintenance: 'amber', suspended: 'amber', breakdown: 'red', cancelled: 'red', inactive: 'red',
};
export function StatusBadge({ status }) {
  return <span className={`badge b-${TONE[status] || 'blue'}`}>{String(status).replace('_', ' ')}</span>;
}

export function StatCard({ icon: Icon, value, label, color }) {
  return (
    <div className="card stat" style={color ? { '--c': color } : undefined}>
      <div className="ico"><Icon size={20} /></div>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

export function SeatMap({ capacity, taken = [], selected, onSelect, disabled }) {
  const cells = [];
  for (let n = 1; n <= capacity; n++) {
    const isTaken = taken.includes(n);
    cells.push(
      <button key={n} type="button" disabled={isTaken || disabled} className={`seat${isTaken ? ' taken' : ''}${selected === n ? ' mine' : ''}`} onClick={() => onSelect?.(n)} aria-label={`Seat ${n}${isTaken ? ', taken' : ''}`} aria-pressed={selected === n}>
        {n}
      </button>
    );
    if (n % 4 === 2) cells.push(<span key={`a${n}`} aria-hidden="true" />);
  }
  return (
    <div>
      <div className="bus-shell">
        <div className="bus-front"><span>Front door</span><span className="wheel" title="Driver" /></div>
        <div className="seats">{cells}</div>
      </div>
      <div className="legend">
        <span style={{ '--c': 'color-mix(in srgb, var(--green) 10%, var(--surface))', '--b': 'var(--green)' }}>Free</span>
        <span style={{ '--c': 'var(--line)' }}>Taken</span>
        <span style={{ '--c': 'var(--amber)', '--b': 'var(--ink)' }}>Your seat</span>
      </div>
    </div>
  );
}

export function RouteArt({ className = 'route-art' }) {
  return (
    <svg className={className} viewBox="0 0 420 300" fill="none" aria-hidden="true">
      <path d="M-10 250 C 90 250, 90 150, 190 150 S 300 60, 430 50" stroke="#1f3a57" strokeWidth="10" strokeLinecap="round" />
      <path d="M-10 250 C 90 250, 90 150, 190 150 S 300 60, 430 50" stroke="#ffb81c" strokeWidth="3" strokeDasharray="2 14" strokeLinecap="round" />
      {[[40, 250], [190, 150], [330, 84]].map(([x, y]) => (<g key={x}><circle cx={x} cy={y} r="14" fill="#0c1b2e" stroke="#ffb81c" strokeWidth="5" /></g>))}
      <rect x="352" y="22" width="52" height="52" rx="14" fill="#12a36b" />
      <path d="M365 40h26M365 52h26" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
