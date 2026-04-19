const userModel = require("../models/user.model");


async function getUserProfile(req, res){
    
    try{
        const user = await userModel.findById(req.user._id).select("-password");

        if(!user){
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            data : user
        });
    }catch(err){
        console.log(err);
        return res.status(500).json({
            success: false,
            message: "Error in getUserProfile"
        });
    }
}

async function updateUserProfile(req, res){

    try{
        const { skills, branch, cgpa} = req.body;

        if(!skills || !branch || !cgpa) {
            return res.status(404).json({
                message: "skills, branch, cgpa something is not found."
            })
        }

        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            { cgpa, skills, branch },
            { new: true }
        );

        return res.status(200).json({
            success: true,
            data : user
        });
    }catch(err){
        console.log(err);
        return res.status(500).json({
            success: false,
            message: "Error in updateUserProfile"
        });
    }
    
}
module.exports = {
    getUserProfile,
    updateUserProfile
}
