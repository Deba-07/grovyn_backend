const router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const { requirePremium } = require("../middleware/premium.middleware");
const {
    freeContent,
    premiumContent
} = require("../controllers/content.controller");

router.get("/free", freeContent);
router.get("/premium", verifyToken, requirePremium, premiumContent);

module.exports = router;