exports.freeContent = (req, res) => {
    res.json({
        success: true,
        data: "This is free content"
    });
};

exports.premiumContent = (req, res) => {
    res.json({
        success: true,
        data: "This is premium content"
    });
};