const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const catchAsync = require("../utils/catchAsync");

const generateTokens = (user) => {
    const accessToken = jwt.sign(
        { userId: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    return { accessToken, refreshToken };
};

exports.register = catchAsync(async (req, res) => {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
        return res.status(400).json({
            success: false,
            message: "Email already registered",
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
        name,
        email,
        password: hashedPassword,
    });

    return res.status(201).json({
        success: true,
        message: "User registered successfully",
    });
});

exports.login = catchAsync(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        return res.status(400).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    const tokens = generateTokens(user);

    const hashedRefreshToken = await bcrypt.hash(tokens.refreshToken, 10);
    user.refreshToken.push(hashedRefreshToken);
    await user.save();

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        },
    });
});

exports.refreshToken = catchAsync(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({
            success: false,
            message: "Refresh token required",
        });
    }

    try {
        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        const user = await User.findById(decoded.userId);
        if (!user || !user.refreshToken || user.refreshToken.length === 0) {
            return res.status(403).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        let isValid = false;
        let matchedHash = null;
        for (const rt of user.refreshToken) {
            if (await bcrypt.compare(refreshToken, rt)) {
                isValid = true;
                matchedHash = rt;
                break;
            }
        }

        if (!isValid) {
            return res.status(403).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        const tokens = generateTokens(user);

        const newHashedRefreshToken = await bcrypt.hash(tokens.refreshToken, 10);
        user.refreshToken = user.refreshToken.filter(token => token !== matchedHash);
        user.refreshToken.push(newHashedRefreshToken);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            data: tokens,
        });
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: "Invalid or expired refresh token",
        });
    }
});

exports.logout = catchAsync(async (req, res) => {
    const userId = req.user._id;

    await User.findByIdAndUpdate(userId, {
        refreshToken: [],
    });

    return res.status(200).json({
        success: true,
        message: "Logged out of all devices successfully",
    });
});