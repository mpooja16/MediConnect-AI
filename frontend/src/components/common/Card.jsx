const Card = ({ children, className = '', hoverable = false, ...props }) => (
  <div
    className={`
      bg-white rounded-2xl border border-neutral-100 shadow-card p-6
      ${hoverable ? 'hover:shadow-card-hover transition-shadow duration-200' : ''}
      ${className}
    `}
    {...props}
  >
    {children}
  </div>
);

export default Card;