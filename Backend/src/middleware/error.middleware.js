function notFound(req, res) {
    return res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
}

// Central error handler: maps common Mongoose / body-parser errors to proper status codes.
function errorHandler(err, req, res, next) {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Internal server error";

    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid id";
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors).map((e) => e.message).join(", ");
    } else if (err.code === 11000) {
        statusCode = 409;
        message = "A record with this value already exists";
    } else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Request body is not valid JSON";
    }

    if (statusCode >= 500) console.error(err);
    if (statusCode === 500) message = "Internal server error";

    if (res.headersSent) return next(err);

    return res.status(statusCode).json({ success: false, message });
}

module.exports = {
    notFound,
    errorHandler,
};
