const router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const { allowRoles } = require("../middleware/role.middleware");
const {
    getAllUsers,
    promoteToAdmin,
    getAllPayments,
    getPlatformStats
} = require("../controllers/admin.controller");

router.use(verifyToken);
router.use(allowRoles("ADMIN"));

router.get("/users", getAllUsers);
router.patch("/users/:userId/promote", promoteToAdmin);
router.get("/payments", getAllPayments);
router.get("/stats", getPlatformStats);

module.exports = router;