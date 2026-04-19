require("dotenv").config();
const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken")
async function authMiddleware( req, res, next) {

    try{
        // Get Token
        const token = req.header("Authorization") || req.cookies?.token;

        // Check Token recieved or not
        if(!token) {
            return res.status(401).json({
                message: "Forbidden, Token not found"
            })
        }

        // verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find user who have this token
        const user = await userModel.findById(decoded.userId)

        if(!user) {
            return res.status(403).json({
                message: "Forbidden, User not found"
            })
        }

        // ab isko req.user me dal do
        req.user = user;

        next();
    }
    catch(err){
        console.log("Error in authmiddleware");
        return res.status(500).json({
            message: "Error in authMidlleware"
        })
    }
    
}

const roleMiddleware = (...roles) => {
    return (req, res, next) => {
        if(!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Forbidden, You don't have access to this resource"
            })
        }
        next();
    }

}

module.exports = {
    authMiddleware,
    roleMiddleware
}