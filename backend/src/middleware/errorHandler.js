export const notFound = (req, res) => res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });

export const errorHandler = (err, _req, res, _next) => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'This value already exists' });
  if (err.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ message: 'This item is in use and cannot be removed' });
  const status = err.status || 500;
  if (status === 500) console.error('[SUTMS API ERROR]', err);
  const message = status === 500 && process.env.NODE_ENV === 'production'
    ? 'Server error. Please try again'
    : (err.message || 'Server error. Please try again');
  res.status(status).json({ message });
};
