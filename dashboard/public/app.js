// State management
let authToken = localStorage.getItem('authToken');
let currentUser = null;
let modules = [];
let refreshInterval = null;

// DOM elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const currentUserSpan = document.getElementById('current-user');
const refreshBtn = document.getElementById('refresh-btn');
const modulesList = document.getElementById('modules-list');
const editModal = document.getElementById('edit-modal');

// Stats elements
const totalModulesEl = document.getElementById('total-modules');
const onlineModulesEl = document.getElementById('online-modules');
const offlineModulesEl = document.getElementById('offline-modules');

// Modal elements
const editModuleId = document.getElementById('edit-module-id');
const editEnv1 = document.getElementById('edit-env1');
const editEnv2 = document.getElementById('edit-env2');
const editError = document.getElementById('edit-error');
const saveChangesBtn = document.getElementById('save-changes-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const modalCloseBtn = document.querySelector('.modal-close');

// API helper
async function apiCall(endpoint, options = {}) {
    const config = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    };

    if (authToken) {
        config.headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(endpoint, config);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Request failed');
    }

    return data;
}

// Authentication
async function login(username, password) {
    try {
        const data = await apiCall('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('authToken', authToken);

        showDashboard();
        startAutoRefresh();
    } catch (error) {
        loginError.textContent = error.message;
    }
}

async function logout() {
    try {
        await apiCall('/api/auth/logout', { method: 'POST' });
    } catch (error) {
        console.error('Logout error:', error);
    }

    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    stopAutoRefresh();
    showLogin();
}

async function checkAuth() {
    if (!authToken) {
        showLogin();
        return false;
    }

    try {
        const data = await apiCall('/api/auth/me');
        currentUser = data.user;
        return true;
    } catch (error) {
        authToken = null;
        localStorage.removeItem('authToken');
        showLogin();
        return false;
    }
}

function showLogin() {
    loginScreen.classList.remove('hidden');
    dashboardScreen.classList.add('hidden');
}

function showDashboard() {
    loginScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    currentUserSpan.textContent = `👤 ${currentUser.username} (${currentUser.role})`;
    loadModules();
}

// Modules management
async function loadModules() {
    try {
        const data = await apiCall('/api/modules');
        modules = data.modules;
        renderModules();
        updateStats();
    } catch (error) {
        console.error('Failed to load modules:', error);
    }
}

function renderModules() {
    if (modules.length === 0) {
        modulesList.innerHTML = '<div class="empty-state">No modules connected yet</div>';
        return;
    }

    const isAdmin = currentUser && currentUser.role === 'admin';

    modulesList.innerHTML = modules.map(module => `
        <div class="module-card">
<div class="module-id">${module.displayName || module.moduleId}</div>

            <div class="module-info">
                <div class="module-id">${module.moduleId}</div>
                <div class="module-env">
                    <div class="env-item">
                        <div class="env-label">ENV1</div>
                        <div class="env-value">${module.env1 || '—'}</div>
                    </div>
                    <div class="env-item">
                        <div class="env-label">ENV2</div>
                        <div class="env-value">${module.env2 || '—'}</div>
                    </div>
                </div>
                <div class="module-meta">
                    Status: <strong>${module.status}</strong> |
                    Last heartbeat: ${new Date(module.lastHeartbeat).toLocaleTimeString()}
                </div>
            </div>
            <div class="module-actions">
    ${isAdmin ? `
        <button class="btn btn-edit btn-small" onclick="editModule('${module.moduleId}')">✏️ Edit</button>
        <button class="btn btn-small" onclick="assignModule('${module.moduleId}')">👤 Assign</button>
        <button class="btn btn-small" onclick="renameGlobal('${module.moduleId}')">🏷️ Rename</button>
        <button class="btn btn-delete btn-small" onclick="deleteModule('${module.moduleId}')">🗑️ Delete</button>
    ` : `
        <button class="btn btn-small" onclick="renamePrivate('${module.moduleId}')">🏷️ Rename</button>
        <button class="btn btn-edit btn-small" onclick="editModule('${module.moduleId}')">✏️ Edit</button>
    `}
</div>

        </div>
    `).join('');
}

function updateStats() {
    totalModulesEl.textContent = modules.length;
    onlineModulesEl.textContent = modules.filter(m => m.status === 'online').length;
    offlineModulesEl.textContent = modules.filter(m => m.status === 'offline').length;
}

function editModule(moduleId) {
    const module = modules.find(m => m.moduleId === moduleId);
    if (!module) return;

    editModuleId.value = module.moduleId;
    editEnv1.value = module.env1 || '';
    editEnv2.value = module.env2 || '';
    editError.textContent = '';

    editModal.classList.remove('hidden');
}

async function saveModuleChanges() {
    const moduleId = editModuleId.value;
    const ENV1 = editEnv1.value;
    const ENV2 = editEnv2.value;

    try {
        await apiCall(`/api/modules/${moduleId}/update`, {
            method: 'POST',
            body: JSON.stringify({ ENV1, ENV2 })
        });

        editModal.classList.add('hidden');
        loadModules();
    } catch (error) {
        editError.textContent = error.message;
    }
}

async function deleteModule(moduleId) {
    if (!confirm(`Are you sure you want to delete module "${moduleId}"?`)) {
        return;
    }

    try {
        await apiCall(`/api/modules/${moduleId}`, {
            method: 'DELETE'
        });

        loadModules();
    } catch (error) {
        alert(`Failed to delete module: ${error.message}`);
    }
}

function closeModal() {
    editModal.classList.add('hidden');
}

// Auto-refresh
function startAutoRefresh() {
    refreshInterval = setInterval(loadModules, 3000);
}

function stopAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }
}

// Event listeners
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    login(username, password);
});

logoutBtn.addEventListener('click', logout);
refreshBtn.addEventListener('click', loadModules);
saveChangesBtn.addEventListener('click', saveModuleChanges);
cancelEditBtn.addEventListener('click', closeModal);
modalCloseBtn.addEventListener('click', closeModal);

editModal.addEventListener('click', (e) => {
    if (e.target === editModal) {
        closeModal();
    }
});

// Global functions for onclick handlers
window.editModule = editModule;
window.deleteModule = deleteModule;
async function assignModule(moduleId) {
    const username = prompt('Assign to user (ex: user1 or user2):');
    if (!username) return;

    const valid = ['user1', 'user2'];
    if (!valid.includes(username)) {
        alert('User not found');
        return;
    }
    

    try {
        await apiCall(`/api/modules/${moduleId}/assign`, {
            method: 'POST',
            body: JSON.stringify({ username })
        });
        loadModules();
    } catch (e) {
        alert(e.message);
    }
}

async function renameGlobal(moduleId) {
    const name = prompt('Enter global name:');
    if (name === null) return;

    try {
        await apiCall(`/api/modules/${moduleId}/rename-global`, {
            method: 'POST',
            body: JSON.stringify({ name })
        });
        loadModules();
    } catch (e) {
        alert(e.message);
    }
}

async function renamePrivate(moduleId) {
    const name = prompt('Enter private name:');
    if (name === null) return;

    try {
        await apiCall(`/api/modules/${moduleId}/rename-private`, {
            method: 'POST',
            body: JSON.stringify({ name })
        });
        loadModules();
    } catch (e) {
        alert(e.message);
    }
}

window.assignModule = assignModule;
window.renameGlobal = renameGlobal;
window.renamePrivate = renamePrivate;

// Initialize
async function init() {
    const isAuthenticated = await checkAuth();
    if (isAuthenticated) {
        showDashboard();
        startAutoRefresh();
    } else {
        showLogin();
    }
}

init();
