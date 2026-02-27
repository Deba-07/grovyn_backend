class ApiResponse {
    static success(res, { statusCode = 200, message = "Success", data = null }) {
        return res.status(statusCode).json({
            success: true,
            message,
            data
        });
    }

    static error(res, { statusCode = 500, message = "Error", error = null }) {
        return res.status(statusCode).json({
            success: false,
            message,
            error
        });
    }
}

module.exports = ApiResponse;