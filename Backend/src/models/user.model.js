const mongoose = require('mongoose');
const { BRANCHES } = require('../config/constants');
const { PREP_TRACKS, PREP_COMPANY_SLUGS } = require('../config/prepCatalog');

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
        required: [true, 'Password is required'],
        select: false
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
        index: true
    },

    // Preparation: which tracks the student practises (core and/or tech) and the companies they are targeting
    tracks: {
        type: [String],
        enum: PREP_TRACKS,
        default: ["core"]
    },
    targetCompanies: {
        type: [String],
        enum: PREP_COMPANY_SLUGS,
        default: []
    },

    rollNumber: {
        type: String,
        trim: true,
        uppercase: true,
        index: true,
        sparse: true
    },

    branch: {
        type: String,
        enum: BRANCHES,
        required: function () {
            return this.role === "student";
        },
        index: true
    }

}, {
    timestamps: true
});

// Never send the password hash to the client, wherever a user document is serialised.
userSchema.set('toJSON', {
    transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
    }
});

const userModel = mongoose.model('User', userSchema);

module.exports = userModel;
