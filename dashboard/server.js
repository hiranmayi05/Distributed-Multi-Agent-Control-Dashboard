require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const HEARTBEAT_TIMEOUT = parseInt(process.env.HEARTBEAT_TIMEOUT) || 15000;


const modules = new Map(); // In-memory storage
const users = new Map();
const sessions = new Map();

// RBAC additions
const privateNames = new Map(); // username => { moduleId => name }

// Initializing demo users
users.set('admin', { username: 'admin', password: 'admin123', role: 'admin' });
users.set('user1', { username: 'user1', password: 'user123', role: 'user' });
users.set('user2', { username: 'user2', password: 'user123', role: 'user' });


app.use(express.json());  // Middleware
app.use(express.static(path.join(__dirname, 'public')));

//  session authentication middleware
function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.user = sessions.get(token);
  next();
}

// Authorization middleware for admin-only operations
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: admin access required' });
  }
  next();
}

// Generating simple token
function generateToken() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Authentication of endpoints
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  const user = users.get(username);

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = generateToken();
  sessions.set(token, { username: user.username, role: user.role });

  res.json({
    success: true,
    token,
    user: { username: user.username, role: user.role }
  });
});

app.post('/api/auth/logout', authenticate, (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  sessions.delete(token);
  res.json({ success: true });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// Module registration endpoint
app.post('/api/modules/register', (req, res) => {
  try {
    const { moduleId, env1, env2, port } = req.body;

    if (!moduleId) {
      return res.status(400).json({ error: 'moduleId is required' });
    }

    const now = Date.now();

    // Register or update module
    modules.set(moduleId, {
      moduleId,
      env1: env1 || '',
      env2: env2 || '',
      port: port || null,
      status: 'online',
      lastHeartbeat: now,
      registeredAt: modules.has(moduleId) ? modules.get(moduleId).registeredAt : now,
      owner: null,             
      globalName: moduleId      
    });


    console.log(`✓ Module registered: ${moduleId}`);

    res.json({
      success: true,
      message: 'Module registered successfully'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Heartbeat endpoint
app.post('/api/modules/heartbeat', (req, res) => {
  try {
    const { moduleId } = req.body;

    console.log('❤️ Heartbeat received from', moduleId, 'at', new Date().toISOString()); // add this

    if (!moduleId) {
      return res.status(400).json({ error: 'moduleId is required' });
    }

    const module = modules.get(moduleId);

    if (!module) {
      return res.status(404).json({ error: 'Module not found' });
    }

    module.lastHeartbeat = Date.now();
    module.status = 'online';

    res.json({ success: true });
  } catch (error) {
    console.error('Heartbeat error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all authenticated modules
app.get('/api/modules', authenticate, (req, res) => {
  const now = Date.now();
  let list = Array.from(modules.values()).map(m => {
    const isOnline = (now - m.lastHeartbeat) < HEARTBEAT_TIMEOUT;
    return {
      ...m,
      status: isOnline ? 'online' : 'offline'
    };
  });

  if (req.user.role !== 'admin') {
    list = list.filter(m => m.owner === req.user.username);
    list = list.map(m => {
      
      const userNames = privateNames.get(req.user.username) || {};  // apply private naming
      const privateName = userNames[m.moduleId] || m.globalName;
      return {
        ...m,
        displayName: `${privateName} (${m.moduleId})`
      };
    });
  } else {
    // admin sees global names
    list = list.map(m => ({
      ...m,
      displayName: `${m.globalName} (${m.moduleId})`
    }));
  }

  res.json({ modules: list });
});


// Update module environment variables (admin only)

app.post('/api/modules/:moduleId/update', authenticate, requireAdmin, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { ENV1, ENV2 } = req.body;

    const module = modules.get(moduleId);
    if (!module) return res.status(404).json({ error: 'Module not found' });

    if (ENV1 !== undefined) module.env1 = ENV1;
    if (ENV2 !== undefined) module.env2 = ENV2;

    if (module.port) {
      try {
        const agentUrl = `http://localhost:${module.port}/update-env`;
        await axios.post(agentUrl, { ENV1, ENV2 });
        return res.json({ success: true, message: 'Environment variables updated', module });
      } catch (e) {
        return res.status(500).json({ error: 'Failed to push updates to agent', details: e.message });
      }
    }

    return res.status(400).json({ error: 'Agent port not available' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Assign (admin)
app.post('/api/modules/:moduleId/assign', authenticate, requireAdmin, (req, res) => {
  const { moduleId } = req.params;
  const { username } = req.body;
  const m = modules.get(moduleId);

  if (!m) return res.status(404).json({ error: 'Module not found' });
  if (!users.has(username)) return res.status(404).json({ error: 'User not found' });

  m.owner = username;
  res.json({ success: true });
});

// Rename global (admin)
app.post('/api/modules/:moduleId/rename-global', authenticate, requireAdmin, (req, res) => {
  const { moduleId } = req.params;
  const { name } = req.body;
  const m = modules.get(moduleId);
  if (!m) return res.status(404).json({ error: 'Module not found' });

  m.globalName = name || moduleId;
  res.json({ success: true });
});

// Rename private (user or admin)
app.post('/api/modules/:moduleId/rename-private', authenticate, (req, res) => {
  const { moduleId } = req.params;
  const { name } = req.body;
  const m = modules.get(moduleId);
  if (!m) return res.status(404).json({ error: 'Module not found' });

  if (req.user.role !== 'admin' && m.owner !== req.user.username) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (!privateNames.has(req.user.username)) {
    privateNames.set(req.user.username, {});
  }
  privateNames.get(req.user.username)[moduleId] = name || m.globalName;
  res.json({ success: true });
});

// Delete (admin only)
app.delete('/api/modules/:moduleId', authenticate, requireAdmin, (req, res) => {
  const { moduleId } = req.params;
  if (!modules.has(moduleId)) return res.status(404).json({ error: 'Module not found' });

  modules.delete(moduleId);
  res.json({ success: true });
});


// Periodic cleanup of offline modules
setInterval(() => {
  const now = Date.now();
  for (const [moduleId, module] of modules.entries()) {
    if ((now - module.lastHeartbeat) > HEARTBEAT_TIMEOUT) {
      module.status = 'offline';
    }
  }
}, 5000);

// Starting the server
const server = app.listen(PORT, () => {
  console.log(`\n🎛️  Dashboard server running on http://localhost:${PORT}`);
  console.log(`\n Demo Credentials:`);
  console.log(`   Username: admin / Password: admin123`);
  console.log(`   Username: user1 / Password: user123`);
  console.log(`   Username: user2 / Password: user123`);
  console.log(`\n⏱️  Heartbeat timeout: ${HEARTBEAT_TIMEOUT}ms\n`);
});

server.keepAliveTimeout = 20000; // 20 seconds
server.headersTimeout = 25000;   
