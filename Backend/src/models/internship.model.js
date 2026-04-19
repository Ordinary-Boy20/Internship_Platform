const mongoose = require('mongoose');

const internshipSchema = new mongoose.Schema({
    title: { 
        type: String, 
        required: [true, "Internship title is required"],
        trim: true 
    },
    companyName: { 
        type: String, 
        required: [true, "Company name is required"],
        trim: true 
    },
    description: { 
        type: String,
        trim: true
    },
    eligibility: {
        minCgpa: { 
            type: Number, 
            default: 0,
            min: 0,
            max: 10,
            index: true
        },
        branches: [{ 
            type: String, 
            enum: ['CSE', 'EE', 'ME', 'Civil', 'ECE', 'Other'],
            trim: true 
        }],
        Skills: [{ 
            type: String, 
            trim: true 
        }],

        preferredSkills: [{
            type: String,
            trim: true
        }]
    },
    formFields: [
        {
        key : { type: String, required: true },
        label: { type: String, required: true },
        type: { 
            type: String, 
            enum: ["text", "number", "file", "url"], 
            default: "text" 
        },
        required: { type: Boolean, default: false }
        }
    ],
    deadline: { 
        type: Date, 
        required: [true, "Application deadline is required"] 
    },
    status: {
        type: String,
        enum: ["active", "closed"],
        default: "active"
    },

    isLocked : {
        type: Boolean,
        default: false , 
    },

    stipend: {
        type: Number,
        default: 0,
        min: 0
    },

    location: {
        type: String,
        trim: true
    },

    type: {
        type: String,
        enum: ["full-time", "part-time", "remote"],
        default: "full-time"
    },

    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User", 
        required: true
    }
    }, {
    timestamps: true 
    });

const  InternshipModel = mongoose.model('Internship', internshipSchema);

module.exports = InternshipModel;