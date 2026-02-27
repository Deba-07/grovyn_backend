exports.requirePremium = (req, res, next) => {
    if (!req.user.isPremium) {
        return res.status(403).json({
            success: false,
            message: "Premium membership required"
        });
    }
    next();
};