const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    class: {
        type: String,
        required: true
    },
    gender: {
        type: String, // 'M' or 'F'
        default: ""
    },
    birthDate: {
        type: Date
    },
    schoolId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'School'
    },
    grades: [{
        subject: String,
        trimester: Number, // 1, 2 or 3
        d1: { type: Number, default: null },
        d2: { type: Number, default: null },
        d3: { type: Number, default: null },
        d4: { type: Number, default: null },
        d5: { type: Number, default: null },
        average: { type: Number, default: null },
        comment: { type: String, default: "" },
        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Teacher'
        },
        date: {
            type: Date,
            default: Date.now
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Student', StudentSchema);
