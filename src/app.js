require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { globalErrorHandler } = require("./middleware/error.middleware");
const { generalLimiter } = require("./middleware/rateLimit.middleware");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(generalLimiter);

app.get("/", ((req, res, next) => {

    return res.status(200).json({
        "success": true,
        "message": "Welcome to Backend API"
    })
}))

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api/payments", require("./routes/payment.routes"));
app.use("/api/content", require("./routes/content.routes"));

app.use(globalErrorHandler);

module.exports = app;