const router = require("express").Router();
const { register, login, refreshToken, logout } = require("../controllers/auth.controller");
const { authLimiter } = require("../middleware/rateLimit.middleware");
const { validateRegistration, validateLogin } = require("../middleware/validation.middleware");
const { verifyToken } = require("../middleware/auth.middleware");

router.post("/register", authLimiter, validateRegistration, register);
router.post("/login", authLimiter, validateLogin, login);
router.post("/refresh", authLimiter, refreshToken);
router.post("/logout", authLimiter, verifyToken, logout);

module.exports = router;