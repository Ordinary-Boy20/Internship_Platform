require("dotenv").config();
const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

async function registerUser(req, res) {
    
    try{

        const { name, email, password, cgpa, branch, skills, role } = req.body;


        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        // Only validate cgpa & branch for students
        if (role === "student") {
            if (!cgpa || !branch) {
                    return res.status(400).json({
                        message: "CGPA and branch are required for students"
                    });
            }
        }

        const userExist = await userModel.findOne({
            $or:[
                { email},
                { name}
            ]
        })

        if(userExist){
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hash = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            name,
            email,
            password: hash,
            cgpa,
            branch,
            skills,
            role: role || "student",
        })

       const token = jwt.sign(
        {userId : user._id},
        process.env.JWT_SECRET,
        {expiresIn: "7d" }
       )

       res.cookie("token",token, {
        httpOnly: true
       })

       return res.status(201).json({
        success: true,
        message: "User registered successfully",
        Data : user,
       })

    }catch(err){
        console.log(err);
        return res.status(500).json({
            success: false,
            message: "Error in RegisterUser"
        });
    }
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, { httpOnly: true });

    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      Data: user,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
        success: false,
      message: "Error in LoginUser"
    });
  }
}

module.exports = {
    registerUser,
    loginUser
}