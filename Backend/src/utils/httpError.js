// Small helper so services can throw errors that carry an HTTP status code.
function createError(statusCode, message) {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
}

module.exports = { createError };
