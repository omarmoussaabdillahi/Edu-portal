document.addEventListener('DOMContentLoaded', () => {
  // Mobile Navigation Toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });
  }

  // Header Scroll Effect
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.1)';
      header.style.background = 'rgba(255, 255, 255, 0.95)';
    } else {
      header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
      header.style.background = 'rgba(255, 255, 255, 0.85)';
    }
  });

  // Highlight active link based on current path
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navItems = document.querySelectorAll('.nav-link');
  
  navItems.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Contact Form Validation (Mock)
  const contactForm = document.getElementById('contactForm');
  const successMessage = document.getElementById('formSuccessMessage');

  if (contactForm && successMessage) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault(); // Prevent page reload
      
      // Simulate sending data
      const btn = contactForm.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Envoi en cours...';
      btn.disabled = true;

      setTimeout(() => {
        // Reset form and show success message after 1.5 seconds mock delay
        contactForm.reset();
        btn.textContent = originalText;
        btn.disabled = false;
        
        successMessage.textContent = 'Votre message a été envoyé avec succès ! Notre équipe vous répondra sous 48h.';
        successMessage.classList.add('success');
        
        // Hide success message after 5 seconds
        setTimeout(() => {
          successMessage.classList.remove('success');
        }, 5000);
      }, 1500);
    });
  }

  // Login Form Authentication (Mock)
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault(); 
      
      // Ne vider que si nécessaire pour éviter de casser la session en cours d'authentification
      // sessionStorage.clear(); 

      const emailInput = document.getElementById('email').value.trim();
      const passwordInput = document.getElementById('password').value.trim();
      
      const btn = loginForm.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Connexion en cours...';
      btn.disabled = true;

      setTimeout(async () => {
        // Récupérer les données depuis l'API Backend MongoDB
        let schoolsList = [];
        let teachersList = [];
        try {
          const [schoolsRes, teachersRes] = await Promise.all([
            fetch('/api/schools'),
            fetch('/api/teachers')
          ]);
          schoolsList = await schoolsRes.json();
          teachersList = await teachersRes.json();
        } catch (err) {
          console.error("Erreur connexion API:", err);
        }
        
        // 1. Chercher si c'est un Principal
        const dynamicPrincipal = schoolsList.find(s => 
           s.principalEmail === emailInput && s.principalPassword === passwordInput
        );

        // 2. Chercher si c'est un Enseignant
        const dynamicTeacher = teachersList.find(t => 
          t.email === emailInput && t.password === passwordInput
        );

        if (dynamicPrincipal) {
          // Success Principal
          sessionStorage.setItem('user_role', 'principal');
          sessionStorage.setItem('current_logged_in_principal', dynamicPrincipal.principalName);
          sessionStorage.setItem('current_logged_in_school', dynamicPrincipal.schoolName);
          sessionStorage.setItem('current_school_id', dynamicPrincipal._id);
          sessionStorage.setItem('school_classes', JSON.stringify(dynamicPrincipal.classes || []));
          sessionStorage.setItem('school_subjects', JSON.stringify(dynamicPrincipal.subjects || []));
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'dashboard.html';
        } else if (dynamicTeacher) {
          // Success Enseignant
          sessionStorage.setItem('user_role', 'teacher');
          sessionStorage.setItem('current_logged_in_principal', dynamicTeacher.name);
          
          // Trouver l'école pour récupérer ses classes dynamiques
          const teacherSchool = schoolsList.find(s => s._id === dynamicTeacher.schoolId);
          if (teacherSchool) {
            sessionStorage.setItem('current_logged_in_school', teacherSchool.schoolName);
            sessionStorage.setItem('school_classes', JSON.stringify(teacherSchool.classes || []));
            sessionStorage.setItem('school_subjects', JSON.stringify(teacherSchool.subjects || []));
          } else {
            sessionStorage.setItem('current_logged_in_school', 'Enseignant');
            sessionStorage.setItem('school_classes', JSON.stringify([]));
          }

          sessionStorage.setItem('teacher_subjects', JSON.stringify(dynamicTeacher.subjects || [dynamicTeacher.subject]));
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'dashboard.html';
        } else if (emailInput === 'principal@eduportal.com' && passwordInput === 'admin123') {
          // Success Principal (Statique)
          sessionStorage.setItem('user_role', 'principal');
          sessionStorage.setItem('current_logged_in_principal', 'Marc Dupont');
          sessionStorage.setItem('current_logged_in_school', 'École de Test');
          sessionStorage.setItem('current_school_id', 'static_school_id'); // Fallback for testing
          sessionStorage.setItem('school_classes', JSON.stringify(["6ème", "7ème", "8ème", "9ème", "Seconde", "Première", "Terminale"]));
          sessionStorage.setItem('school_subjects', JSON.stringify([
            "Mathématiques", 
            "Français", 
            "Arabe", 
            "Anglais", 
            "Histoire-Géographie", 
            "SVT (Sciences)", 
            "Physique-Chimie", 
            "Éducation Islamique", 
            "Informatique", 
            "Arts Plastiques", 
            "Éducation Physique (EPS)"
          ]));
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'dashboard.html';
        } else if (emailInput === 'superadmin@eduportal.com' && passwordInput === 'superadmin123') {
          // Success Super Admin
          sessionStorage.setItem('user_role', 'superadmin');
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'super_dashboard.html';
        } else {
          // Failure
          if (loginError) {
             loginError.textContent = 'Email ou mot de passe incorrect.';
             loginError.classList.add('active');
          }
          btn.textContent = originalText;
          btn.disabled = false;
        }
      }, 1000);
    });
  }
});

// Session Check and UI Adjustment
window.checkSession = function(allowedRoles = []) {
    const userRole = sessionStorage.getItem('user_role');
    const currentName = sessionStorage.getItem('current_logged_in_principal');
    
    if (!userRole || !currentName) {
        if (!window.location.href.includes('login.html') && !window.location.href.includes('index.html')) {
            sessionStorage.clear();
            window.location.href = 'login.html';
        }
        return null;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        window.location.href = 'dashboard.html';
        return null;
    }

    return { userRole, currentName };
};

// Global Logout Function
window.logout = function() {
    if (confirm("Voulez-vous vraiment vous déconnecter ?")) {
        sessionStorage.clear();
        window.location.href = 'index.html';
    }
};
