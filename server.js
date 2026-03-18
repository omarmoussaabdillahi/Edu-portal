const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const dns = require('dns');

// dns.setServers(['8.8.8.8', '8.8.4.4']); // Supprimé pour compatibilité Render

// Charger les variables d'environnement depuis le fichier .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Autoriser les requêtes depuis votre site (frontend)
app.use(express.json()); // Permettre au serveur de lire le format JSON
app.use(express.static('public')); // Servir les fichiers statiques (HTML, CSS, JS)

// Connexion à la base de données MongoDB
const mongoURI = process.env.MONGO_URI;

console.log('⏳ Tentative de connexion à MongoDB...');
mongoose.connect(mongoURI, {
    serverSelectionTimeoutMS: 5000, 
})
.then(() => console.log('✅ Succès : Connecté à la base de données MongoDB (Atlas)'))
.catch((err) => console.error('❌ Erreur de connexion initiale MongoDB:', err.message));

// Écouteurs pour surveiller la connexion en temps réel
mongoose.connection.on('error', err => {
    console.error('❌ Erreur de connexion MongoDB durant l\'exécution:', err);
});

mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB déconnecté.');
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
        const newTeacher = new Teacher(req.body);
        const savedTeacher = await newTeacher.save();
        res.status(201).json(savedTeacher);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 2. Récupérer tous les enseignants
app.get('/api/teachers', async (req, res) => {
    try {
        const teachers = await Teacher.find();
        res.json(teachers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 3. Supprimer un enseignant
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
// 1. Récupérer tous les élèves
app.get('/api/students', async (req, res) => {
    try {
        const students = await Student.find();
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

// Gestion du Frontend (Catch-all)
// Utilisation de app.use() sans chemin pour capturer tout ce qui n'a pas été géré par les routes API
app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ message: 'API route not found' });
    }
    res.sendFile(__dirname + '/public/index.html');
});

// Démarrer le serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur en cours d'exécution sur http://localhost:${PORT}`);
});
