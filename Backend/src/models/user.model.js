const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true
    },

    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: [true, 'Password is required']
    },

    role: {
        type: String,
        enum: ['student', 'admin'],
        default: 'student',
        required: true
    },

    cgpa: {
        type: Number,
        min: 0,
        max: 10,
        required: function () {
            return this.role === "student";
        },
        index: true
    },

    skills: {
        type: [String],
        default: [],
        index: true,
        required: function () {
            return this.role === "student";
        }
    },

    branch: {
        type: String,
        enum: ['CSE', 'EE', 'ME', 'Civil', 'ECE', 'Other'],
        required: function () {
            return this.role === "student";
        },
        index: true
    }

}, {
    timestamps: true
});

const userModel = mongoose.model('User', userSchema);

module.exports = userModel;