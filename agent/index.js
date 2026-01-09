require('dotenv').config();
const express = require('express');
const axios = require('axios');

// In-memory environment variables
let env = {
  MODULE_ID: process.env.MODULE_ID || 'unknown',
  ENV1: process.env.ENV1 || 'default1',
  ENV2: process.env.ENV2 || 'default2'
};

const DASHBOARD_URL = process.env.DASHBOARD_URL || 'http://localhost:3000';
const AGENT_PORT = process.env.AGENT_PORT || 4001;
const HEARTBEAT_INTERVAL = 5000; // 5 seconds

const app = express();
app.use(express.json());

// Print current environment values
function printEnvValues() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Module: ${env.MODULE_ID}`);
  console.log(`  ENV1: ${env.ENV1}`);
  console.log(`  ENV2: ${env.ENV2}`);
  console.log('---');
}

// Register with dashboard
async function registerWithDashboard() {
  try {
    const response = await axios.post(`${DASHBOARD_URL}/api/modules/register`, {
      moduleId: env.MODULE_ID,
      env1: env.ENV1,
      env2: env.ENV2,
      port: AGENT_PORT
    });
    console.log(`✓ Registered with dashboard: ${env.MODULE_ID}`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to register with dashboard:`, error.message);
    return false;
  }
}

// Send heartbeat to dashboard
async function sendHeartbeat() {
  try {
    await axios.post(`${DASHBOARD_URL}/api/modules/heartbeat`, {
      moduleId: env.MODULE_ID
    });
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      const details = error.response.data && error.response.data.error ? error.response.data.error : error.message;

      console.error(` Heartbeat failed: HTTP ${status} - ${details}`);

      if (status === 404) {
        console.log('↻ Module not found on dashboard, attempting re-registration...');
        const registered = await registerWithDashboard();
        if (!registered) {
          console.error('✗ Re-registration with dashboard failed');
        }
      }
    } else {
      console.error(`✗ Heartbeat failed (network):`, error.code || error.message);
    }
  }
}

// Endpoint to receive environment variable updates from dashboard
app.post('/update-env', (req, res) => {
  try {
    const { ENV1, ENV2 } = req.body;

    if (ENV1 !== undefined) {
      env.ENV1 = ENV1;
      console.log(`✓ Updated ENV1 to: ${ENV1}`);
    }

    if (ENV2 !== undefined) {
      env.ENV2 = ENV2;
      console.log(`✓ Updated ENV2 to: ${ENV2}`);
    }

    res.json({
      success: true,
      message: 'Environment variables updated',
      currentValues: {
        ENV1: env.ENV1,
        ENV2: env.ENV2
      }
    });
  } catch (error) {
    console.error('Error updating environment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    moduleId: env.MODULE_ID,
    env: {
      ENV1: env.ENV1,
      ENV2: env.ENV2
    }
  });
});

// Start the agent
async function start() {
  // Start HTTP server
  app.listen(AGENT_PORT, () => {
    console.log(`\n🚀 Agent ${env.MODULE_ID} started on port ${AGENT_PORT}`);
  });

  // Register with dashboard
  const registered = await registerWithDashboard();

  if (!registered) {
    console.log('⚠ Will retry registration on next heartbeat...');
  }

  // Print initial values
  printEnvValues();

  // Start periodic tasks
  setInterval(() => {
    printEnvValues();
    sendHeartbeat();
  }, HEARTBEAT_INTERVAL);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Agent shutting down...');
  process.exit(0);
});

start();
