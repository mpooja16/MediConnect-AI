const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-neutral-100 text-neutral-500 border-neutral-200',
  no_show: 'bg-red-50 text-red-700 border-red-200',
};

const Badge = ({ status, children }) => (
  <span
    className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${
      STATUS_STYLES[status] || 'bg-neutral-100 text-neutral-600 border-neutral-200'
    }`}
  >
    {children || status?.replace('_', ' ')}
  </span>
);

export default Badge;