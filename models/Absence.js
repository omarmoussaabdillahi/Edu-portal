const mongoose = require('mongoose');

const AbsenceSchema = new mongoose.Schema({
    studentId: {
        type: String, // Changed to String for better compatibility with legacy/static IDs
        required: true
    },
    schoolId: {
        type: String, // Changed to String for better compatibility with legacy/static IDs
        required: true
    },
    class: {
        type: String,
        required: true
    },
    startDate: {
        type: Date,
        required: true
    },
    startTime: {
        type: String, // "08:00"
        default: "08:00"
    },
    endDate: {
        type: Date,
        required: true
    },
    endTime: {
        type: String, // "12:00"
        default: "12:00"
    },
    status: {
        type: String, // 'Absent', 'Justifié'
        enum: ['Absent', 'Justifié'],
        default: 'Absent'
    },
    comment: {
        type: String,
        default: ""
    },
    recordedBy: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Absence', AbsenceSchema);
