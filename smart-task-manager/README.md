# ⚡ TaskFlow — Smart Task Management System

A full-stack Python web application built with Flask, PostgreSQL, WebSockets, and Pandas/NumPy analytics.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, Flask 3.x |
| Database | PostgreSQL + SQLAlchemy ORM |
| Auth | Flask-Login + Flask-Bcrypt |
| Real-time | WebSockets via Flask-SocketIO |
| Analytics | Pandas + NumPy |
| Frontend | HTML5, CSS3, Vanilla JS |

---

## Project Structure

```
smart-task-manager/
├── app/
│   ├── __init__.py          # App factory (Flask, SQLAlchemy, SocketIO)
│   ├── models/
│   │   └── __init__.py      # User & Task models
│   └── routes/
│       ├── auth.py          # Register / Login / Logout
│       ├── tasks.py         # CRUD REST API + WebSocket events
│       ├── analytics.py     # Pandas/NumPy analytics endpoint
│       └── main.py          # Serves the dashboard
├── templates/
│   ├── base.html
│   ├── login.html
│   ├── register.html
│   └── index.html           # Full SPA dashboard
├── static/
│   ├── css/style.css
│   └── js/app.js
├── schema.sql               # Raw SQL schema for PostgreSQL
├── requirements.txt
├── run.py                   # App entry point
└── .env.example
```

---

## Setup Instructions

### 1. Clone & create virtual environment

```bash
git clone <your-repo-url>
cd smart-task-manager
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set up PostgreSQL

```bash
# Install PostgreSQL if needed, then:
psql -U postgres -f schema.sql
```

Or manually:
```sql
CREATE DATABASE taskmanager;
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your actual values:
# SECRET_KEY=your-secret-key
# DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/taskmanager
```

### 4. Run the app

```bash
python run.py
```

Open http://localhost:5000 in your browser.

---

## REST API Reference

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Log in |
| GET | `/auth/logout` | Log out |
| GET | `/auth/me` | Current user info |

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/` | Get all tasks (supports `?status=` and `?priority=` filters) |
| POST | `/api/tasks/` | Create a task |
| GET | `/api/tasks/<id>` | Get single task |
| PUT | `/api/tasks/<id>` | Update a task |
| DELETE | `/api/tasks/<id>` | Delete a task |

#### Task JSON shape
```json
{
  "title": "Fix login bug",
  "description": "Optional details",
  "priority": "high",       // low | medium | high
  "status": "pending"       // pending | in_progress | completed
}
```

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/` | Returns Pandas/NumPy computed stats |

---

## WebSocket Events

Connect to namespace `/ws`.

| Event (server → client) | Payload | Description |
|--------------------------|---------|-------------|
| `connected` | `{message}` | Fired on successful WS connect |
| `task_added` | Task object | Broadcast when a task is created |
| `task_updated` | Task object | Broadcast when a task is updated |
| `task_deleted` | `{id}` | Broadcast when a task is deleted |

---

## Evaluation Checklist

- [x] Flask & REST APIs (Register, Login, Logout, CRUD)
- [x] PostgreSQL Integration (Users + Tasks tables, FK, indexes)
- [x] Code Quality (Blueprints, factory pattern, clean separation)
- [x] Pandas & NumPy (Analytics: completion %, averages, groupby)
- [x] WebSocket Feature (Live task add/update/delete notifications)
- [x] Frontend UI (Responsive dashboard, task cards, analytics view)
