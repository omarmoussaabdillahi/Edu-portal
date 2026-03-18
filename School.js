const mongoose = require('mongoose');

const SchoolSchema = new mongoose.Schema({
    schoolName: {
        type: String,
        required: true
    },
    principalName: {
        type: String,
        required: true
    },
    principalEmail: {
        type: String,
        required: true,
        unique: true
    },
    principalPassword: {
        type: String,
        required: true
    },
    principalPhone: {
        type: String
    },
    status: {
        type: String,
        default: 'Actif'
    },
    classes: {
        type: [String],
        default: []
    },
    subjects: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('School', SchoolSchema);
