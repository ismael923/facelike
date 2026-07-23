// middleware/authMiddleware.js

// Bloque l'acces aux routes API si l'utilisateur n'est pas connecte
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Non authentifie. Veuillez vous connecter.' });
}

// Bloque l'acces si l'utilisateur n'est pas administrateur
function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.is_admin) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Acces reserve aux administrateurs.' });
}

// Redirige vers /login.html les pages HTML protegees si non connecte
function requireLoginPage(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.redirect('/login.html');
}

module.exports = { isAuthenticated, isAdmin, requireLoginPage };
