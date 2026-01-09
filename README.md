# Multi-Agent Dashboard System

A complete Node.js system for managing multiple agent modules with a centralized dashboard. Agents connect to the dashboard, send periodic heartbeats, and receive environment variable updates in real-time.

## Features

### Agent Module
- Reads environment variables (ENV1, ENV2, MODULE_ID) from `.env` file
- Prints current values every 5 seconds
- Registers with dashboard on startup
- Sends periodic heartbeats to indicate online status
- HTTP endpoint to receive environment variable updates from dashboard
- Updates variables in memory without modifying OS environment
- Built with Express.js and Axios

### Dashboard
- Tracks multiple agent modules by MODULE_ID
- Real-time online/offline status based on heartbeat timestamps
- Update ENV1 and ENV2 for any module via UI
- Pushes updates to agents via HTTP
- Handles multiple simultaneous agents
- Overwrites state when agent reconnects
- In-memory storage (no database required)
- User authentication with sessions
- Multi-user support
- Clean, responsive UI with vanilla JavaScript

## Project Structure

```
.
├── agent/
│   ├── index.js           # Main agent application
│   ├── package.json       # Agent dependencies
│   └── .env.example       # Example environment variables
│
├── dashboard/
│   ├── server.js          # Dashboard server
│   ├── package.json       # Dashboard dependencies
│   ├── .env.example       # Example environment variables
│   └── public/
│       ├── index.html     # Dashboard UI
│       ├── styles.css     # Styling
│       └── app.js         # Frontend JavaScript
│
└── README.md              # This file
```

## Prerequisites

- Node.js v18 or higher
- npm (comes with Node.js)

## Installation

### Step 1: Install Dashboard Dependencies

```bash
cd dashboard
npm install
```

### Step 2: Configure Dashboard Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env if needed (optional - defaults work fine)
# PORT=3000
# HEARTBEAT_TIMEOUT=15000
```

### Step 3: Install Agent Dependencies

```bash
cd ../agent
npm install
```

### Step 4: Configure Agent Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your module details
# You can create multiple .env files for multiple agents
```

## Running the System

### Start the Dashboard

```bash
cd dashboard
npm start
```

The dashboard will start on `http://localhost:3000`

**Default Login Credentials:**
- Username: `admin` / Password: `admin123`
- Username: `user1` / Password: `user123`
- Username: `user2` / Password: `user123`

### Start Agent Module(s)

#### Single Agent

```bash
cd agent
npm start
```

#### Multiple Agents

You can run multiple agents simultaneously by creating separate directories or using different terminal windows with different environment variables.

**Option 1: Multiple Terminal Windows**

Terminal 1:
```bash
cd agent
MODULE_ID=agent-001 ENV1=value1 ENV2=value2 AGENT_PORT=4001 npm start
```

Terminal 2:
```bash
cd agent
MODULE_ID=agent-002 ENV1=valueA ENV2=valueB AGENT_PORT=4002 npm start
```

Terminal 3:
```bash
cd agent
MODULE_ID=agent-003 ENV1=testX ENV2=testY AGENT_PORT=4003 npm start
```

**Option 2: Multiple Agent Directories**

```bash
# Create multiple agent instances
cp -r agent agent-001
cp -r agent agent-002
cp -r agent agent-003

# Configure each with unique .env files
# Then start each in separate terminals
cd agent-001 && npm start
cd agent-002 && npm start
cd agent-003 && npm start
```

## Usage Guide

### Dashboard Interface

1. **Login**: Navigate to `http://localhost:3000` and login with provided credentials

2. **View Modules**: The dashboard displays all connected agents with:
   - Online/Offline status indicators
   - Current ENV1 and ENV2 values
   - Last heartbeat timestamp
   - Module statistics

3. **Update Environment Variables**:
   - Click "Edit" on any module
   - Enter new values for ENV1 and/or ENV2
   - Click "Save Changes"
   - The agent will receive and apply updates immediately

4. **Delete Module**: Click "Delete" to remove a module from the dashboard

5. **Auto-Refresh**: The dashboard automatically refreshes every 3 seconds

### Agent Module

The agent will:
- Print its current environment values every 5 seconds
- Show registration confirmation
- Display any updates received from dashboard
- Automatically reconnect if disconnected

**Example Output:**
```
 Agent agent-001 started on port 4001
✓ Registered with dashboard: agent-001

[2024-01-08T10:30:00.000Z] Module: agent-001
  ENV1: value1
  ENV2: value2
---

✓ Updated ENV1 to: new_value_from_dashboard
```

## Configuration Options

### Agent Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MODULE_ID` | Unique identifier for the agent | `unknown` |
| `ENV1` | First environment variable | `default1` |
| `ENV2` | Second environment variable | `default2` |
| `DASHBOARD_URL` | Dashboard server URL | `http://localhost:3000` |
| `AGENT_PORT` | Port for agent HTTP server | `4001` |

### Dashboard Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Dashboard server port | `3000` |
| `HEARTBEAT_TIMEOUT` | Milliseconds before marking agent offline | `15000` |

## API Endpoints

### Dashboard API

#### Authentication
- `POST /api/auth/login` - Login and get auth token
- `POST /api/auth/logout` - Logout and invalidate token
- `GET /api/auth/me` - Get current user info

#### Module Management (Requires Authentication)
- `GET /api/modules` - Get all modules
- `POST /api/modules/:moduleId/update` - Update module environment variables
- `DELETE /api/modules/:moduleId` - Delete module

#### Module Registration (No Auth Required)
- `POST /api/modules/register` - Register new module
- `POST /api/modules/heartbeat` - Send heartbeat

### Agent API

- `POST /update-env` - Receive environment variable updates
- `GET /health` - Health check endpoint

## Architecture

### Communication Flow

```
┌─────────┐                  ┌───────────┐
│  Agent  │◄────register────►│ Dashboard │
│ Module  │                  │  Server   │
└─────────┘                  └───────────┘
     │                             │
     │─────heartbeat (5s)─────────►│
     │                             │
     │◄────update ENV vars─────────│
     │                             │
     ▼                             ▼
  Prints                      Web UI
  values                    (Browser)
```

### Status Detection

- Agents send heartbeats every 5 seconds
- Dashboard marks agents offline if no heartbeat for 15 seconds (configurable)
- Status is checked on every dashboard refresh

### State Management

- All data stored in memory (no database)
- Module state persists across dashboard restarts (as long as agents keep running)
- If agent reconnects with same MODULE_ID, state is overwritten

## Authentication

The system includes simple session-based authentication:

- Login required to view and manage modules
- Token stored in localStorage
- Session expires on logout or server restart
- Demo users included for testing

**Production Note**: This uses simple authentication suitable for demos. For production, implement proper password hashing, secure session management, and HTTPS.

## Troubleshooting

### Agent Can't Connect to Dashboard
- Ensure dashboard is running first
- Check `DASHBOARD_URL` in agent's `.env`
- Verify no firewall blocking connections

### Module Shows Offline
- Check if agent is still running
- Verify heartbeat interval and timeout settings
- Look for network connectivity issues

### Port Already in Use
- Change `AGENT_PORT` to a different port for each agent
- Change dashboard `PORT` if 3000 is taken

### Updates Not Reaching Agent
- Verify agent's HTTP endpoint is accessible
- Check agent port configuration
- Look for firewall/network restrictions

## Development

### Adding New Features

**Agent Side:**
- Edit `agent/index.js`
- Add new endpoints as needed
- Update environment variables in `.env.example`

**Dashboard Side:**
- Edit `dashboard/server.js` for backend changes
- Edit `dashboard/public/` files for frontend changes
- No build step required (vanilla JS)

### Adding Users

Edit `dashboard/server.js` and add to the users Map:

```javascript
users.set('newuser', {
  username: 'newuser',
  password: 'password123',
  role: 'user'
});
```

## Security Considerations

- Environment variables updated in memory only (OS environment not modified)
- Simple authentication included (use proper auth for production)
- No persistent storage of sensitive data
- Each agent runs on separate port
- Dashboard validates all inputs

## License

MIT

## Support

For issues or questions, please refer to the code comments or create an issue in the repository.
