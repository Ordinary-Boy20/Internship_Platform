require('dotenv').config();
const mongoose = require('mongoose');
const dns = require("dns");

const connectionDB = async() => {
    try{
        dns.setServers(["1.1.1.1", "8.8.8.8"])
        await mongoose.connect(process.env.MONGO_URI)
        console.log("DataBase is connected")
    }catch(err){
        console.error("Database connection error:", err);
    }
}

module.exports = connectionDB;