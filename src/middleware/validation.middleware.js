const Joi = require('joi');
const ApiResponse = require('../utils/apiResponse');

exports.validateRegistration = (req, res, next) => {
    const schema = Joi.object({
        name: Joi.string().min(2).max(50).required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).max(30).required()
    });

    const { error } = schema.validate(req.body);
    if (error) {
        return ApiResponse.error(res, {
            statusCode: 400,
            message: error.details[0].message
        });
    }
    next();
};

exports.validateLogin = (req, res, next) => {
    const schema = Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().required()
    });

    const { error } = schema.validate(req.body);
    if (error) {
        return ApiResponse.error(res, {
            statusCode: 400,
            message: error.details[0].message
        });
    }
    next();
};

exports.validatePayment = (req, res, next) => {
    const schema = Joi.object({
        paymentId: Joi.string().hex().length(24).required(),
        simulateFailure: Joi.boolean().optional()
    });

    const { error } = schema.validate(req.body);
    if (error) {
        return ApiResponse.error(res, {
            statusCode: 400,
            message: error.details[0].message
        });
    }
    next();
};
