// middleware/errorMiddleware.js

function notFoundHandler(req, res, next) {
  res.status(404).json({ success: false, message: 'Ressource introuvable.' });
}

function errorHandler(err, req, res, next) {
  console.error(err.stack || err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Erreur interne du serveur.'
  });
}

module.exports = { notFoundHandler, errorHandler };
