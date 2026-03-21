const mongoose = require('mongoose');

const StaffSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    surname: { type: String },
    fullName: { type: String }, // Calculated for search
    function: { type: String, required: true },
    department: { type: String, required: true },
    email: { type: String },
    phone: { type: String },
    contractType: { type: String, enum: ['Plein temps', 'Temps partiel', 'Contractuel'], default: 'Plein temps' },
    status: { type: String, enum: ['Actif', 'Inactif', 'En pause'], default: 'Actif' },
    entryDate: { type: Date, default: Date.now },
    schoolId: { type: String, required: true },
    systemRole: { type: String, enum: ['Admin', 'Principal', 'Teacher', 'Secretary', 'Accountant', 'Supervisor', 'Guest'], default: 'Guest' },
    monthlySalary: { type: Number },
    socialSecurityNumber: { type: String },
    image: { type: String }, // URL to avatar
    createdAt: { type: Date, default: Date.now }
});

// Middleware to update fullName
StaffSchema.pre('save', function() {
    this.fullName = `${this.firstName} ${this.lastName} ${this.surname || ''}`.trim();
});

module.exports = mongoose.model('Staff', StaffSchema);
