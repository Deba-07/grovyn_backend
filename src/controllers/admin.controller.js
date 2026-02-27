const User = require("../models/user.model");
const Payment = require("../models/payment.model");
const ApiResponse = require("../utils/apiResponse");
const catchAsync = require("../utils/catchAsync");

exports.getAllUsers = catchAsync(async (req, res) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const users = await User.find().select("-password").skip(skip).limit(limit);
    const total = await User.countDocuments();

    return ApiResponse.success(res, {
        message: "Users fetched successfully",
        data: { users, page, limit, total, pages: Math.ceil(total / limit) }
    });
});

exports.promoteToAdmin = catchAsync(async (req, res) => {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
        return ApiResponse.error(res, {
            statusCode: 404,
            message: "User not found"
        });
    }

    user.role = "ADMIN";
    await user.save();

    return ApiResponse.success(res, {
        message: "User promoted to ADMIN"
    });
});

exports.getAllPayments = catchAsync(async (req, res) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const payments = await Payment.find().populate("user", "name email").skip(skip).limit(limit);
    const total = await Payment.countDocuments();

    return ApiResponse.success(res, {
        message: "Payments fetched successfully",
        data: { payments, page, limit, total, pages: Math.ceil(total / limit) }
    });
});

exports.getPlatformStats = catchAsync(async (req, res) => {
    const totalUsers = await User.countDocuments();
    const totalPremiumUsers = await User.countDocuments({ isPremium: true });
    const totalPayments = await Payment.countDocuments({ status: "SUCCESS" });
    const totalRevenueAgg = await Payment.aggregate([
        { $match: { status: "SUCCESS" } },
        { $group: { _id: null, totalRevenue: { $sum: "$amount" } } }
    ]);

    const totalRevenue = totalRevenueAgg[0]?.totalRevenue || 0;

    return ApiResponse.success(res, {
        message: "Platform stats fetched",
        data: {
            totalUsers,
            totalPremiumUsers,
            totalPayments,
            totalRevenue
        }
    });
});