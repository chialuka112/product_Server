require("dotenv").config();
const jwt = require("jsonwebtoken");

function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"] || req.headers["Authorization"];

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided. Please log in." });
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  jwt.verify(token, process.env.JWT_SECRET || "dev-secret", (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: "Invalid or expired token. Please log in again." });
    }
    // Attach decoded user payload to request so routes can use req.user
    req.user = decoded;
    next();
  });
}

module.exports = verifyToken;

