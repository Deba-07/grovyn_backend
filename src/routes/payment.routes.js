const router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const { validatePayment } = require("../middleware/validation.middleware");
const {
    createPayment,
    confirmPayment
} = require("../controllers/payment.controller");

router.post("/create", verifyToken, createPayment);
router.post("/confirm", verifyToken, validatePayment, confirmPayment);

module.exports = router;