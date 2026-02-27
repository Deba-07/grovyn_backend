const Payment = require("../models/payment.model");
const ApiResponse = require("../utils/apiResponse");
const catchAsync = require("../utils/catchAsync");

exports.createPayment = catchAsync(async (req, res) => {
    const payment = await Payment.create({
        user: req.user._id,
        amount: 1000
    });

    res.status(201).json({
        success: true,
        paymentId: payment._id
    });
});

exports.confirmPayment = catchAsync(async (req, res) => {
    const { paymentId, simulateFailure } = req.body;

    const payment = await Payment.findById(paymentId);

    if (!payment || payment.user.toString() !== req.user._id.toString()) {
        return ApiResponse.error(res, {
            statusCode: 404,
            message: "Payment not found"
        });
    }

    if (payment.status !== "PENDING") {
        return ApiResponse.error(res, {
            statusCode: 400,
            message: "Payment already processed"
        });
    }

    if (simulateFailure) {
        payment.status = "FAILED";
        await payment.save();

        return ApiResponse.error(res, {
            statusCode: 400,
            message: "Payment failed"
        });
    }

    payment.status = "SUCCESS";
    payment.transactionId = "TXN_" + Date.now();
    await payment.save();

    req.user.isPremium = true;
    await req.user.save();

    return ApiResponse.success(res, {
        message: "Payment successful"
    });
});