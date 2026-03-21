const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const dns = require('dns');

// Résoudre les problèmes de connexion SRV (MongoDB Atlas) sur certains réseaux
try {
    dns.setServers(['8.8.8.8', '8.8.4.4']);
} catch (e) {
    console.log("Note: Impossible de changer les serveurs DNS (normal sur certains hébergeurs)");
}

// Charger les variables d'environnement depuis le fichier .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
console.log("SERVER RELOADED AT " + new Date().toISOString());

// Middleware
app.use(cors()); // Autoriser les requêtes depuis votre site (frontend)
app.use(express.json()); // Permettre au serveur de lire le format JSON

// TEST ABSENCE POST AT TOP
app.post('/api/absences', async (req, res) => {
    console.log("!!! TOP-LEVEL POST /api/absences HIT !!!", req.body);
    try {
        const Absence = require('./models/Absence');
        const newAbsence = new Absence(req.body);
        const savedAbsence = await newAbsence.save();
        res.status(201).json(savedAbsence);
    } catch (err) {
        console.error("Erreur validation Absence:", err.message, req.body);
        res.status(400).json({ message: err.message });
    }
});

app.use(express.static('public')); // Servir les fichiers statiques (HTML, CSS, JS)

// Global logger to trace all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Connexion à la base de données MongoDB
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
    console.error('❌ ERREUR : La variable MONGO_URI est absente dans le fichier .env');
    process.exit(1);
}

const connectDB = async () => {
    console.log('⏳ Tentative de connexion à MongoDB Atlas...');
    try {
        await mongoose.connect(mongoURI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        console.log('✅ Succès : Connecté à la base de données MongoDB (Atlas)');
    } catch (err) {
        console.error('❌ Échec de connexion initiale MongoDB :');
        console.error('   - Message :', err.message);
        console.error('   - Vérifiez : (1) Votre connexion internet, (2) L\'autorisation IP sur Atlas (Network Access), (3) Vos identifiants dans .env');
        
        console.log('🔄 Prochaine tentative de connexion dans 10 secondes...');
        setTimeout(connectDB, 10000);
    }
};

connectDB();

// Écouteurs pour surveiller la connexion en temps réel
mongoose.connection.on('error', err => {
    console.error('❌ Erreur de connexion MongoDB durant l\'exécution:', err.message);
});

mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB déconnecté. Tentative de reconnexion en cours...');
});

const School = require('./models/School');

// Routes pour les Écoles
// 1. Créer une école
app.post('/api/schools', async (req, res) => {
    try {
        console.log('--- Tentative de création d\'école ---');
        console.log('Données reçues:', req.body);
        const newSchool = new School(req.body);
        const savedSchool = await newSchool.save();
        console.log('✅ École créée avec succès:', savedSchool.schoolName);
        res.status(201).json(savedSchool);
    } catch (err) {
        console.error('❌ Erreur lors de la création:', err.message);
        res.status(400).json({ message: err.message });
    }
});

// 2. Récupérer toutes les écoles
app.get('/api/schools', async (req, res) => {
    try {
        const schools = await School.find();
        res.json(schools);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/schools/:id', async (req, res) => {
    try {
        const school = await School.findById(req.params.id);
        res.json(school);
    } catch (err) {
        res.status(404).json({ message: "École non trouvée" });
    }
});

// 3. Modifier une école
app.put('/api/schools/:id', async (req, res) => {
    try {
        const { oldPassword, newPassword, ...otherData } = req.body;
        if (oldPassword && newPassword) {
            const school = await School.findById(req.params.id);
            if (!school) return res.status(404).json({ message: "École non trouvée" });
            if (school.principalPassword !== oldPassword) {
                return res.status(401).json({ message: "Ancien mot de passe incorrect" });
            }
            school.principalPassword = newPassword;
            await school.save();
            return res.json({ message: "Mot de passe principal mis à jour !" });
        }
        const updatedSchool = await School.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(updatedSchool);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 4. Supprimer une école
app.delete('/api/schools/:id', async (req, res) => {
    try {
        await School.findByIdAndDelete(req.params.id);
        res.json({ message: 'École supprimée avec succès' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


const Teacher = require('./models/Teacher');

// Routes pour les Enseignants
// 1. Ajouter un enseignant
app.post('/api/teachers', async (req, res) => {
    try {
        const teacherData = req.body;
        
        // Si le schoolId est invalide pour MongoDB (comme 'static_school_id'), 
        // on le retire pour permettre l'enregistrement (il sera "orphelin")
        if (teacherData.schoolId && !mongoose.Types.ObjectId.isValid(teacherData.schoolId)) {
            console.log("Retrait du schoolId invalide pour la création:", teacherData.schoolId);
            delete teacherData.schoolId;
        }

        const newTeacher = new Teacher(teacherData);
        const savedTeacher = await newTeacher.save();
        res.status(201).json(savedTeacher);
    } catch (err) {
        if (err.code === 11000) {
            console.error("Erreur doublon email:", err.message);
            res.status(400).json({ message: "Cette adresse email est déjà utilisée par un autre enseignant." });
        } else {
            console.error("Erreur backend POST /api/teachers:", err.message);
            res.status(400).json({ message: "Erreur de validation : " + err.message });
        }
    }
});

// 2. Récupérer les enseignants (permissif par défaut pour éviter les disparitions)
app.get('/api/teachers', async (req, res) => {
    try {
        const { schoolId } = req.query;
        let query = {};
        if (schoolId && schoolId !== 'null' && schoolId !== 'undefined') {
            const isHexId = schoolId === '507f1f77bcf86cd799439011';
            query = { 
                $or: [
                    { schoolId: schoolId },
                    { schoolId: isHexId ? 'static_school_id' : schoolId },
                    { schoolId: { $exists: false } }, 
                    { schoolId: null }
                ] 
            };
        }

        const teachers = await Teacher.find(query);
        res.json(teachers);
    } catch (err) {
        console.error("Erreur backend GET /api/teachers:", err.message);
        res.status(500).json({ message: err.message });
    }
});

// 2.5 Récupérer un enseignant spécifique
app.get('/api/teachers/:id', async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.params.id);
        res.json(teacher);
    } catch (err) {
        res.status(404).json({ message: "Enseignant non trouvé" });
    }
});

// 3. Modifier un enseignant
app.put('/api/teachers/:id', async (req, res) => {
    try {
        const { oldPassword, newPassword, ...otherData } = req.body;
        if (oldPassword && newPassword) {
            const teacher = await Teacher.findById(req.params.id);
            if (!teacher) return res.status(404).json({ message: "Enseignant non trouvé" });
            if (teacher.password !== oldPassword) {
                return res.status(401).json({ message: "Ancien mot de passe incorrect" });
            }
            teacher.password = newPassword;
            await teacher.save();
            return res.json({ message: "Mot de passe mis à jour !" });
        }
        const updatedTeacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(updatedTeacher);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 4. Supprimer un enseignant
app.delete('/api/teachers/:id', async (req, res) => {
    try {
        await Teacher.findByIdAndDelete(req.params.id);
        res.json({ message: 'Enseignant supprimé avec succès' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

const Student = require('./models/Student');

// Routes pour les Élèves
// 1. Récupérer les élèves (avec filtrage par école optionnel)
app.get('/api/students', async (req, res) => {
    try {
        const { schoolId, className } = req.query;
        const query = (schoolId && schoolId !== 'null') ? { 
            $or: [
                { schoolId: schoolId }, 
                { schoolId: (schoolId === '507f1f77bcf86cd799439011') ? 'static_school_id' : schoolId },
                { schoolId: { $exists: false } }, 
                { schoolId: null }
            ] 
        } : {};

        if (className) {
            query.class = className;
        }

        const students = await Student.find(query);
        res.json(students);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. Créer un élève
app.post('/api/students', async (req, res) => {
    try {
        const newStudent = new Student(req.body);
        const savedStudent = await newStudent.save();
        res.status(201).json(savedStudent);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 2. Modifier un élève
app.put('/api/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(student);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 2.5 Supprimer un élève
app.delete('/api/students/:id', async (req, res) => {
    try {
        await Student.findByIdAndDelete(req.params.id);
        res.json({ message: 'Élève supprimé' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2.6 Supprimer les élèves d'une classe spécifique
app.delete('/api/students/bulk-delete/:schoolId/:className', async (req, res) => {
    try {
        const { schoolId, className } = req.params;
        const result = await Student.deleteMany({ schoolId, class: className });
        res.json({ message: `${result.deletedCount} élèves supprimés de la classe ${className}` });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 3. Ajouter/Modifier une note
app.post('/api/students/:id/grade', async (req, res) => {
    try {
        const { subject, trimester, d1, d2, d3, d4, d5, average, comment, teacherId } = req.body;
        const student = await Student.findById(req.params.id);
        
        if (!student) return res.status(404).json({ message: 'Élève non trouvé' });

        const gradeIndex = student.grades.findIndex(g => g.subject === subject && g.trimester === parseInt(trimester));
        
        const gradeData = {
            subject,
            trimester: parseInt(trimester),
            d1, d2, d3, d4, d5, average, comment,
            teacherId,
            date: Date.now()
        };

        if (gradeIndex > -1) {
            student.grades[gradeIndex] = { ...student.grades[gradeIndex].toObject(), ...gradeData };
        } else {
            student.grades.push(gradeData);
        }

        await student.save();
        res.json(student);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

const Absence = require('./models/Absence');

// Routes for Absences
app.get('/api/absences', async (req, res) => {
    try {
        const { schoolId, studentId, className, startDate, endDate } = req.query;
        let query = {};
        if (schoolId && schoolId !== 'null') {
            query.$or = [
                { schoolId: schoolId },
                { schoolId: (schoolId === '507f1f77bcf86cd799439011') ? 'static_school_id' : schoolId }
            ];
        }
        if (studentId) query.studentId = studentId;
        if (className) query.class = className;
        if (startDate || endDate) {
            query.startDate = {};
            if (startDate) query.startDate.$gte = new Date(startDate);
            if (endDate) query.startDate.$lte = new Date(endDate);
        }
        const absences = await Absence.find(query).populate('studentId', 'name').sort({ startDate: -1 });
        res.json(absences);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});



app.put('/api/absences/:id', async (req, res) => {
    try {
        const updated = await Absence.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

app.get('/api/absences/stats', async (req, res) => {
    try {
        const { schoolId } = req.query;
        if (!schoolId) return res.status(400).json({ message: "schoolId required" });
        const total = await Absence.countDocuments({ schoolId });
        const justified = await Absence.countDocuments({ schoolId, status: 'Justifié' });
        const statsByMonth = await Absence.aggregate([
            { $match: { schoolId: schoolId } },
            { $group: { _id: { $month: "$startDate" }, count: { $sum: 1 } } },
            { $sort: { "_id": 1 } }
        ]);
        const topAbsents = await Absence.aggregate([
            { $match: { schoolId: schoolId } },
            { $group: { _id: "$studentId", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
            { $addFields: {
                studentObjId: { $cond: { if: { $eq: [{ $strLenCP: "$_id" }, 24] }, then: { $toObjectId: "$_id" }, else: "$_id" } }
            }},
            { $lookup: { from: 'students', localField: 'studentObjId', foreignField: '_id', as: 'studentInfo' } },
            { $unwind: { path: "$studentInfo", preserveNullAndEmptyArrays: true } },
            { $project: { name: { $ifNull: ["$studentInfo.name", "Élève Inconnu"] }, count: 1 } }
        ]);
        res.json({ total, justified, statsByMonth, topAbsents });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
const Staff = require('./models/Staff');

// Routes pour le Personnel Administratif
// 1. Récupérer le personnel (avec filtres)
app.get('/api/staff', async (req, res) => {
    try {
        const { schoolId, function: func, department, status, contractType, search } = req.query;
        let query = {};
        
        if (schoolId && schoolId !== 'null') {
            query.$or = [
                { schoolId: schoolId },
                { schoolId: (schoolId === '507f1f77bcf86cd799439011') ? 'static_school_id' : schoolId }
            ];
        }

        if (func && func !== 'Toutes les fonctions') query.function = func;
        if (department) query.department = department;
        if (status && status !== 'Tous les statuts') query.status = status;
        if (contractType && contractType !== 'Tous les types') query.contractType = contractType;
        
        if (search) {
            query.$or = [
                ...(query.$or || []),
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const staff = await Staff.find(query).sort({ firstName: 1 });
        res.json(staff);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. Ajouter un membre du personnel
app.post('/api/staff', async (req, res) => {
    try {
        console.log('--- Tentative d\'ajout de personnel ---', req.body.firstName, req.body.lastName);
        const newStaff = new Staff(req.body);
        const saved = await newStaff.save();
        console.log('✅ Personnel ajouté:', saved.fullName);
        res.status(201).json(saved);
    } catch (err) {
        console.error('❌ Erreur ajout personnel:', err.message);
        res.status(400).json({ message: err.message });
    }
});

// 3. Modifier un membre
app.put('/api/staff/:id', async (req, res) => {
    try {
        console.log('--- Modification personnel ID:', req.params.id);
        const updated = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true });
        console.log('✅ Personnel mis à jour:', updated.fullName);
        res.json(updated);
    } catch (err) {
        console.error('❌ Erreur modif personnel:', err.message);
        res.status(400).json({ message: err.message });
    }
});

// 4. Supprimer un membre
app.delete('/api/staff/:id', async (req, res) => {
    try {
        console.log('--- Suppression personnel ID:', req.params.id);
        await Staff.findByIdAndDelete(req.params.id);
        console.log('✅ Personnel supprimé');
        res.json({ message: 'Membre du personnel supprimé' });
    } catch (err) {
        console.error('❌ Erreur suppression personnel:', err.message);
        res.status(500).json({ message: err.message });
    }
});


// Gestion du Frontend (Catch-all)
// Utilisation de app.use() sans chemin pour capturer tout ce qui n'a pas été géré par les routes API
app.use((req, res) => {
    console.log(`CATCH-ALL hit: ${req.method} ${req.path}`);
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ message: 'API route not found' });
    }
    res.sendFile(__dirname + '/public/index.html');
});

// Démarrer le serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur en cours d'exécution sur http://localhost:${PORT}`);
});
