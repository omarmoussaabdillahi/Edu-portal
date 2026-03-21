// Password Visibility Toggle
window.togglePassword = function(id, iconId) {
    const passwordInput = document.getElementById(id);
    const toggleBtn = document.querySelector(`button[onclick*="${id}"]`);
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        if (toggleBtn) toggleBtn.textContent = '👁️‍🗨️'; // Icon for visible
    } else {
        passwordInput.type = 'password';
        if (toggleBtn) toggleBtn.textContent = '👁️'; // Icon for hidden
    }
};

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

        if (dynamicPrincipal && dynamicPrincipal.status === 'Suspendu') {
          if (loginError) {
            loginError.textContent = 'Votre compte établissement est suspendu. Veuillez contacter l\'administrateur.';
            loginError.classList.add('active');
          }
          btn.textContent = originalText;
          btn.disabled = false;
          return;
        }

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
          sessionStorage.setItem('current_user_id', dynamicPrincipal._id); // Set consistent user ID
          sessionStorage.setItem('school_classes', JSON.stringify(dynamicPrincipal.classes || []));
          sessionStorage.setItem('school_subjects', JSON.stringify(dynamicPrincipal.subjects || []));
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'dashboard.html';
        } else if (dynamicTeacher) {
          // Success Enseignant
          sessionStorage.setItem('user_role', 'teacher');
          sessionStorage.setItem('current_logged_in_principal', dynamicTeacher.name); // Nom d'affichage
          sessionStorage.setItem('current_teacher_id', dynamicTeacher._id);
          sessionStorage.setItem('current_user_id', dynamicTeacher._id); // Set consistent user ID
          sessionStorage.setItem('current_school_id', dynamicTeacher.schoolId || "");
          
          // Trouver l'école pour récupérer ses classes dynamiques et vérifier le statut
          const teacherSchool = schoolsList.find(s => s._id === dynamicTeacher.schoolId);
          
          if (teacherSchool && teacherSchool.status === 'Suspendu') {
            if (loginError) {
              loginError.textContent = 'L\'accès de votre établissement est suspendu. Veuillez contacter votre direction.';
              loginError.classList.add('active');
            }
            btn.textContent = originalText;
            btn.disabled = false;
            return;
          }

          if (teacherSchool) {
            sessionStorage.setItem('current_logged_in_school', teacherSchool.schoolName);
            sessionStorage.setItem('school_classes', JSON.stringify(teacherSchool.classes || []));
            sessionStorage.setItem('school_subjects', JSON.stringify(teacherSchool.subjects || []));
          } else {
            sessionStorage.setItem('current_logged_in_school', 'Établissement non défini');
            sessionStorage.setItem('school_classes', JSON.stringify([]));
          }

          sessionStorage.setItem('teacher_subjects', JSON.stringify(dynamicTeacher.subjects || [dynamicTeacher.subject]));
          sessionStorage.setItem('teacher_classes', JSON.stringify(dynamicTeacher.classes || []));
          if (loginError) loginError.classList.remove('active');
          window.location.href = 'dashboard.html';
        } else if (emailInput === 'principal@eduportal.com' && passwordInput === 'admin123') {
          // Success Principal (Statique)
          sessionStorage.setItem('user_role', 'principal');
          sessionStorage.setItem('current_logged_in_principal', 'Marc Dupont');
          sessionStorage.setItem('current_logged_in_school', 'École de Test');
          sessionStorage.setItem('current_school_id', '507f1f77bcf86cd799439011'); // Valid hex string for static tests
          sessionStorage.setItem('current_user_id', '507f1f77bcf86cd799439011');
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

  // Sidebar Role-Based Visibility
  window.syncSidebar = function() {
    const userRole = sessionStorage.getItem('user_role');
    const menuTeachers = document.getElementById('menu-teachers');
    const menuStudents = document.getElementById('menu-students');
    const menuSubjects = document.getElementById('menu-subjects');
    const menuBulletins = document.getElementById('menu-bulletins');
    const menuSettings = document.getElementById('menu-settings');
    const menuAbsences = document.getElementById('menu-absences');
    const menuStaff = document.getElementById('menu-staff');

    if (userRole === 'teacher') {
      if (menuTeachers) menuTeachers.style.display = 'none';
      if (menuStudents) menuStudents.style.display = 'none';
      if (menuSubjects) menuSubjects.style.display = 'none';
      if (menuStaff) menuStaff.style.display = 'none';
      if (menuBulletins) menuBulletins.style.display = 'none';
      if (menuAbsences) menuAbsences.style.display = 'block';
      if (menuSettings) menuSettings.style.display = 'block';
    } else if (userRole === 'principal') {
      if (menuTeachers) menuTeachers.style.display = 'block';
      if (menuStudents) menuStudents.style.display = 'block';
      if (menuSubjects) menuSubjects.style.display = 'block';
      if (menuStaff) menuStaff.style.display = 'block';
      if (menuBulletins) menuBulletins.style.display = 'block';
      if (menuAbsences) menuAbsences.style.display = 'block';
      if (menuSettings) menuSettings.style.display = 'block';
    }
  };

  window.syncHeader = function() {
    const userRole = sessionStorage.getItem('user_role');
    const currentName = sessionStorage.getItem('current_logged_in_principal');
    const navNameElem = document.getElementById('principalNavName');
    
    if (navNameElem && currentName) {
        const roleLabel = userRole === 'teacher' ? `Professeur` : "Principal";
        navNameElem.textContent = `${currentName} - ${roleLabel}`;
    }
  };

  window.toggleSubmenu = function(e, id) {
    if (e) e.preventDefault();
    const li = document.getElementById(id);
    if (li) {
        li.classList.toggle('open');
    }
  };

  // Inject Centralized Settings Modal
  window.injectSettingsModal = function() {
    if (document.getElementById('settingsModal')) return;

    const modalHTML = `
      <div id="settingsModal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 2000; justify-content: center; align-items: center;">
        <div class="modal-content" style="background: white; padding: 2rem; border-radius: 12px; width: 550px; position: relative;">
          <div class="close-modal" onclick="closeSettingsModal()" style="position: absolute; top: 1rem; right: 1.5rem; cursor: pointer; font-size: 1.8rem; color: #888; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: #f8f9fa;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </div>
          <h2 id="settingsModalTitle" style="margin-bottom: 0.5rem; font-size: 1.3rem;">Configuration</h2>
          <p id="settingsModalDesc" style="font-size: 0.9rem; color: #666; margin-bottom: 1.5rem;">Gérez vos paramètres.</p>
          
          <div class="modal-tabs" id="settingsModalTabs" style="display: flex; border-bottom: 2px solid #eee; margin-bottom: 1.5rem;">
            <div class="modal-tab active" id="tab-btn-account" onclick="switchTab('account')" style="padding: 0.8rem 1.5rem; cursor: pointer; font-weight: 600; color: var(--primary-blue); border-bottom: 2px solid var(--primary-blue); margin-bottom: -2px;">Mon Compte</div>
            <div class="modal-tab" id="tab-btn-classes" onclick="switchTab('classes')" style="padding: 0.8rem 1.5rem; cursor: pointer; font-weight: 600; color: #666; border-bottom: 2px solid transparent; margin-bottom: -2px; display: none;">Classes</div>
            <div class="modal-tab" id="tab-btn-subjects" onclick="switchTab('subjects')" style="padding: 0.8rem 1.5rem; cursor: pointer; font-weight: 600; color: #666; border-bottom: 2px solid transparent; margin-bottom: -2px; display: none;">Matières</div>
          </div>

          <!-- Tab: Mon Compte -->
          <div id="tab-account" class="tab-content active" style="display: block;">
            <div class="form-group" id="group-accountName" style="margin-bottom: 1rem;">
              <label id="label-name" style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Votre Nom</label>
              <input type="text" id="accountName" class="form-control" style="width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;">
            </div>
            <div class="form-group" id="group-accountEmail" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Adresse Email</label>
              <input type="email" id="accountEmail" class="form-control" style="width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;">
            </div>
            
            <div id="old-pass-group" class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Ancien Mot de Passe</label>
              <input type="password" id="accountOldPassword" class="form-control" style="width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;">
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label id="label-new-pass" style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Nouveau Mot de Passe</label>
              <input type="password" id="accountPassword" class="form-control" style="width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;">
            </div>
            <div id="confirm-pass-group" class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Confirmer le Nouveau Mot de Passe</label>
              <input type="password" id="accountConfirmPassword" class="form-control" style="width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;">
            </div>
            
            <button class="btn btn-primary" style="width: 100%; margin-top: 1rem; padding: 0.8rem; background: var(--primary-blue); color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;" onclick="saveAccountSettings()">Enregistrer le Profil</button>
          </div>

          <!-- Tab: Classes (Initially hidden, populated by Principal views if needed) -->
          <div id="tab-classes" class="tab-content" style="display: none;">
            <div id="currentClassesList" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; max-height: 250px; overflow-y: auto; padding-right: 5px;">
              <!-- Liste des classes -->
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Ajouter une nouvelle classe</label>
              <div style="display: flex; gap: 0.5rem;">
                <input type="text" id="newClassName" class="form-control" style="flex: 1; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;" placeholder="ex: 10ème A">
                <button class="btn btn-primary" style="padding: 0.8rem 1.2rem; background: var(--primary-blue); color: white; border: none; border-radius: 8px; cursor: pointer;" onclick="addClass()">Ajouter</button>
              </div>
            </div>
            <button class="btn btn-primary" style="width: 100%; margin-top: 1rem; padding: 0.8rem; background: #2fcc71; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;" onclick="saveSettings()">Enregistrer les Classes</button>
          </div>
          
          <!-- Tab: Matières (Initially hidden) -->
          <div id="tab-subjects" class="tab-content" style="display: none;">
            <div id="currentSubjectsList" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; max-height: 250px; overflow-y: auto; padding-right: 5px;">
              <!-- Liste des matières -->
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label style="display: block; margin-bottom: 0.5rem; font-weight: 500;">Ajouter une nouvelle matière</label>
              <div style="display: flex; gap: 0.5rem;">
                <input type="text" id="newSubjectName" class="form-control" style="flex: 1; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px;" placeholder="ex: Physique-Chimie">
                <button class="btn btn-primary" style="padding: 0.8rem 1.2rem; background: var(--primary-blue); color: white; border: none; border-radius: 8px; cursor: pointer;" onclick="addSubject()">Ajouter</button>
              </div>
            </div>
            <button class="btn btn-primary" style="width: 100%; margin-top: 1rem; padding: 0.8rem; background: #2fcc71; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;" onclick="saveSettings()">Enregistrer les Matières</button>
          </div>
        </div>
      </div>
    `;
    const div = document.createElement('div');
    div.innerHTML = modalHTML;
    document.body.appendChild(div.firstElementChild);
  };

  window.openSettingsModal = async function() {
    window.injectSettingsModal();
    const userRole = sessionStorage.getItem('user_role');
    const modal = document.getElementById('settingsModal');
    
    // UI Adjustments based on role
    if (userRole === 'teacher') {
      document.getElementById('settingsModalTitle').textContent = "Mon Profil & Sécurité";
      document.getElementById('settingsModalDesc').textContent = "Modifiez votre mot de passe pour sécuriser votre accès.";
      document.getElementById('settingsModalTabs').style.display = 'none';
      document.getElementById('group-accountName').style.display = 'none';
      document.getElementById('group-accountEmail').style.display = 'none';
      document.getElementById('old-pass-group').style.display = 'block';
      document.getElementById('confirm-pass-group').style.display = 'block';
      document.getElementById('label-new-pass').textContent = "Nouveau Mot de Passe";
    } else {
      document.getElementById('settingsModalTitle').textContent = "Configuration de l'Établissement";
      document.getElementById('settingsModalDesc').textContent = "Gérez la structure et le programme de votre école.";
      document.getElementById('settingsModalTabs').style.display = 'flex';
      document.getElementById('group-accountName').style.display = 'block';
      document.getElementById('group-accountEmail').style.display = 'block';
      document.getElementById('old-pass-group').style.display = 'none';
      document.getElementById('confirm-pass-group').style.display = 'none';
      document.getElementById('label-new-pass').textContent = "Nouveau mot de passe (laisser vide pour garder l'actuel)";
      document.getElementById('label-name').textContent = "Nom du Principal";
      
      // Show management tabs for Principal
      document.getElementById('tab-btn-classes').style.display = 'block';
      document.getElementById('tab-btn-subjects').style.display = 'block';
      
      // Load classes/subjects into local memory for editing
      window.localClasses = JSON.parse(sessionStorage.getItem('school_classes') || '[]');
      window.localSubjects = JSON.parse(sessionStorage.getItem('school_subjects') || '[]');
      renderClassTags();
      renderSubjectTags();
    }

    // Load data
    const name = sessionStorage.getItem('current_logged_in_principal') || "";
    const email = ""; // Not stored in session for security but could be fetched
    document.getElementById('accountName').value = name;
    document.getElementById('accountPassword').value = "";
    document.getElementById('accountOldPassword').value = "";
    document.getElementById('accountConfirmPassword').value = "";

    modal.style.display = 'flex';
  };

  window.closeSettingsModal = function() {
    const modal = document.getElementById('settingsModal');
    if (modal) modal.style.display = 'none';
  };

  window.switchTab = function(tab) {
    document.querySelectorAll('.modal-tab').forEach(t => {
       t.style.color = '#666';
       t.style.borderBottomColor = 'transparent';
    });
    document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');

    const btn = document.getElementById(`tab-btn-${tab}`);
    if (btn) {
      btn.style.color = 'var(--primary-blue)';
      btn.style.borderBottomColor = 'var(--primary-blue)';
    }
    const content = document.getElementById(`tab-${tab}`);
    if (content) content.style.display = 'block';
  };

  window.saveAccountSettings = async function() {
    const userRole = sessionStorage.getItem('user_role');
    const newPass = document.getElementById('accountPassword').value;
    const confirmPass = document.getElementById('accountConfirmPassword').value;

    if (newPass && newPass !== confirmPass) {
      alert("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }

    const payload = {};
    if (newPass) payload.password = newPass;

    try {
      let res;
      if (userRole === 'teacher') {
        const teacherId = sessionStorage.getItem('current_teacher_id');
        const oldPass = document.getElementById('accountOldPassword').value;
        if (!oldPass || !newPass) {
          alert("Veuillez remplir tous les champs de mot de passe.");
          return;
        }
        res = await fetch(`/api/teachers/${teacherId}/change-password`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPassword: oldPass, newPassword: newPass })
        });
      } else {
        const schoolId = sessionStorage.getItem('current_school_id');
        const name = document.getElementById('accountName').value;
        const email = document.getElementById('accountEmail').value;
        res = await fetch(`/api/schools/${schoolId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ principalName: name, principalEmail: email, principalPassword: newPass || undefined })
        });
      }

      if (res && res.ok) {
        alert("Profil mis à jour avec succès !");
        closeSettingsModal();
      } else {
        const err = await res.json();
        alert("Erreur : " + (err.message || "Impossible de mettre à jour le profil."));
      }
    } catch (e) {
      alert("Erreur de connexion.");
    }
  };

  // --- Management Logic (Structural) ---
  window.renderClassTags = function() {
    const list = document.getElementById('currentClassesList');
    if (!list) return;
    list.innerHTML = '';
    window.localClasses.forEach((cls, index) => {
      const item = document.createElement('div');
      item.style = 'display: flex; justify-content: space-between; align-items: center; background: #f8f9fa; padding: 0.6rem 1rem; border-radius: 8px; border: 1px solid #eee;';
      item.innerHTML = `
        <span style="font-weight: 600;">${cls}</span>
        <button class="btn" onclick="removeClass(${index})" style="background: #fff5f5; color: #e03131; border: none; cursor: pointer; padding: 0.3rem 0.6rem; border-radius: 4px;">Supprimer</button>
      `;
      list.appendChild(item);
    });
  };

  window.renderSubjectTags = function() {
    const list = document.getElementById('currentSubjectsList');
    if (!list) return;
    list.innerHTML = '';
    window.localSubjects.forEach((sub, index) => {
      const item = document.createElement('div');
      item.style = 'display: flex; justify-content: space-between; align-items: center; background: #f8f9fa; padding: 0.6rem 1rem; border-radius: 8px; border: 1px solid #eee;';
      item.innerHTML = `
        <span style="font-weight: 600;">${sub}</span>
        <button class="btn" onclick="removeSubject(${index})" style="background: #fff5f5; color: #e03131; border: none; cursor: pointer; padding: 0.3rem 0.6rem; border-radius: 4px;">Supprimer</button>
      `;
      list.appendChild(item);
    });
  };

  window.addClass = function() {
    const input = document.getElementById('newClassName');
    const val = input.value.trim();
    if (val && !window.localClasses.includes(val)) {
      window.localClasses.push(val);
      input.value = '';
      renderClassTags();
    }
  };

  window.addSubject = function() {
    const input = document.getElementById('newSubjectName');
    const val = input.value.trim();
    if (val && !window.localSubjects.includes(val)) {
      window.localSubjects.push(val);
      input.value = '';
      renderSubjectTags();
    }
  };

  window.removeClass = function(index) {
    window.localClasses.splice(index, 1);
    renderClassTags();
  };

  window.removeSubject = function(index) {
    window.localSubjects.splice(index, 1);
    renderSubjectTags();
  };

  window.saveSettings = async function() {
    const schoolId = sessionStorage.getItem('current_school_id');
    try {
      const res = await fetch(`/api/schools/${schoolId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classes: window.localClasses,
          subjects: window.localSubjects
        })
      });

      if (res.ok) {
        sessionStorage.setItem('school_classes', JSON.stringify(window.localClasses));
        sessionStorage.setItem('school_subjects', JSON.stringify(window.localSubjects));
        alert("Paramètres de l'établissement mis à jour !");
        location.reload();
      } else {
        alert("Erreur lors de la sauvegarde.");
      }
    } catch (err) {
      alert("Erreur de connexion.");
    }
  };

  syncSidebar();
});

// Session Check and UI Adjustment
window.checkSession = (allowedRoles = []) => {
    const userRole = sessionStorage.getItem('user_role');
    const currentName = sessionStorage.getItem('current_logged_in_principal');
    const schoolId = sessionStorage.getItem('current_school_id');

    if (!userRole) {
        window.location.href = 'login.html';
        return null;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        window.location.href = 'dashboard.html'; // Redirect to home dashboard if unauthorized
        return null;
    }

    return {
        userRole,
        currentName,
        schoolId
    };
};
window.toggleSidebar = () => {
    const sidebar = document.querySelector('.sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    let overlay = document.querySelector('.sidebar-overlay');
    
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
        overlay.onclick = window.toggleSidebar;
    }

    if (sidebar) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
        if (menuToggle) menuToggle.classList.toggle('active');
    }
};

// Global Logout Function
window.logout = function() {
    if (confirm("Voulez-vous vraiment vous déconnecter ?")) {
        sessionStorage.clear();
        window.location.href = 'index.html';
    }
};

// Global Password Toggle
window.togglePassword = function(id) {
    const input = document.getElementById(id);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
    } else {
        input.type = 'password';
    }
};
