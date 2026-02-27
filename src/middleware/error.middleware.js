exports.globalErrorHandler = (err, req, res, next) => {
    console.error(err);

    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(el => el.message);
        return res.status(400).json({
            success: false,
            message: "Invalid input data",
            errors
        });
    }

    if (err.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: `Invalid ${err.path}: ${err.value}.`
        });
    }

    if (err.code === 11000) {
        return res.status(400).json({
            success: false,
            message: `Duplicate field value entered.`
        });
    }

    if (err.name === 'SyntaxError' && err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: "Malformed JSON payload. Please check for trailing commas or syntax errors."
        });
    }

    res.status(500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
};