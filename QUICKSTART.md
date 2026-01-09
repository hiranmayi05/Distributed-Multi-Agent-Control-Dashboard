# Quick Start Guide

Get the system running in 3 simple steps!

## Step 1: Start the Dashboard

Open a terminal and run:

```bash
cd dashboard
npm start
```

You should see:
```
🎛️  Dashboard server running on http://localhost:3000

 Demo Credentials:
   Username: admin / Password: admin123
   Username: user1 / Password: user123

⏱️  Heartbeat timeout: 15000ms
```

Open your browser to: **http://localhost:3000**

## Step 2: Start First Agent

Open a **new terminal** and run:

```bash
cd agent
npm start
```

You should see:
```
 Agent agent-001 started on port 4001
✓ Registered with dashboard: agent-001

[2024-01-08T10:30:00.000Z] Module: agent-001
  ENV1: default_value_1
  ENV2: default_value_2
---
```

## Step 3: Login and Manage Agents

1. Go to **http://localhost:3000** in your browser
2. Login with: `admin` / `admin123`
3. You'll see your agent-001 module online!

## Run Multiple Agents (Optional)

Open additional terminals and run:

```bash
# Terminal 3
cd agent
MODULE_ID=agent-002 ENV1=testing ENV2=abc123 AGENT_PORT=4002 npm start

# Terminal 4
cd agent
MODULE_ID=agent-003 ENV1=production ENV2=xyz789 AGENT_PORT=4003 npm start
```

Refresh the dashboard to see all agents!

## Try It Out

1. Click **"Edit"** on any agent
2. Change ENV1 to `"hello world"`
3. Change ENV2 to `"test123"`
4. Click **"Save Changes"**
5. Watch the agent terminal - it will print the updated values!

That's it! 🎉
