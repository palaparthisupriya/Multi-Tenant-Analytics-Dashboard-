# InsightFlow — Multi-Tenant SaaS Analytics Platform

A production-style, multi-tenant SaaS analytics dashboard built with **Django REST Framework**, **React/Vite**, **PostgreSQL**, and **Redis**. Deployable in a single command via Docker Compose.

---

## 🚀 Quick Start

### Prerequisites
- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/) installed

### Run the Full Stack

```bash
# 1. Clone / enter the project directory
cd "multi tenant dashboard"

# 2. (Optional) Copy env template to configure real OAuth credentials
cp .env.example .env

# 3. Build and start all services
docker-compose up --build

# Services will be available at:
#   Frontend:  http://localhost:3000
#   Backend:   http://localhost:8000
#   Admin:     http://localhost:8000/admin
```

> **No credentials needed!** The app ships with a **Simulation Mode** — click **Simulate Google** or **Simulate GitHub** on the login page to create a session instantly without real OAuth apps.

---

## 🏗️ Architecture

```
Browser (React SPA)
    │
    ├── GET /api/auth/me/          ← Session check on load
    ├── POST /api/auth/google/     ← OAuth code exchange
    ├── GET /api/workspaces/       ← Tenant list
    └── GET /api/w/{slug}/dashboard/summary/  ← Analytics (Redis cached)
                                               ↘ PostgreSQL (cache miss)
```

### Services

| Service    | Technology          | Port  | Purpose                              |
|------------|---------------------|-------|--------------------------------------|
| `db`       | PostgreSQL 15       | 5432  | Primary relational store             |
| `redis`    | Redis 7             | 6379  | Session store + analytics cache      |
| `backend`  | Django + Gunicorn   | 8000  | REST API, OAuth, multi-tenant logic  |
| `frontend` | React + Vite        | 3000  | SPA dashboard                        |

---

## 🗄️ Database Schema

```
User ──────────────────────────────────────┐
  id, email (unique), name,                 │
  avatar_url, provider, provider_user_id    │
                                            │ FK: owner
Workspace ─────────────────────────────────┘
  id, name, slug (unique), owner_id, created_at

WorkspaceMembership  (junction table)
  user_id FK, workspace_id FK,
  role (admin|editor|viewer)
  UNIQUE(user_id, workspace_id)

Event  (analytics data — the core table)
  id, workspace_id FK, event_name,
  payload JSONB, created_at
  INDEX on (workspace_id, created_at)
  INDEX on (workspace_id, event_name)

OAuthConnection
  user_id FK, provider,
  encrypted_access_token, encrypted_refresh_token,
  expires_at
```

---

## 🔐 Multi-Tenancy Design

Every API endpoint under `/api/w/{workspace_slug}/` is protected by the `IsWorkspaceMember` DRF permission class:

```python
# analytics/permissions.py
class IsWorkspaceMember(BasePermission):
    def has_permission(self, request, view):
        workspace_slug = view.kwargs.get('workspace_slug')
        return WorkspaceMembership.objects.filter(
            user=request.user,
            workspace__slug=workspace_slug
        ).exists()
```

- Requests for a workspace a user does NOT belong to → **403 Forbidden**
- All Event/Dashboard queries are always filtered by `workspace=` — **no cross-tenant data leaks**

---

## 🔑 OAuth 2.0 Authentication

Supports **Google** and **GitHub** OAuth 2.0 Authorization Code Flow:

1. Frontend redirects user to provider's OAuth consent page
2. Provider redirects back with `?code=<auth_code>`
3. Frontend POSTs `code` to `/api/auth/google/` or `/api/auth/github/`
4. Backend exchanges code for access token, fetches user profile, creates/retrieves User, stores **encrypted** tokens, establishes **server-side session**

### OAuth Tokens Security
- Stored encrypted in PostgreSQL using **Fernet (AES-128-CBC)** symmetric encryption via the `cryptography` library
- Session stored in **Redis** (not the database) for fast lookup

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint              | Description                        |
|--------|-----------------------|------------------------------------|
| POST   | `/api/auth/google/`   | Login via Google OAuth code        |
| POST   | `/api/auth/github/`   | Login via GitHub OAuth code        |
| GET    | `/api/auth/me/`       | Current authenticated user info    |
| POST   | `/api/auth/logout/`   | Invalidate session and log out     |

### Workspaces
| Method | Endpoint                 | Description                          |
|--------|--------------------------|--------------------------------------|
| GET    | `/api/workspaces/`       | List all workspaces for current user |
| POST   | `/api/workspaces/`       | Create workspace (auto-assigns admin)|
| GET    | `/api/workspaces/{slug}/`| Get single workspace detail          |

### Analytics (Tenant-Scoped)
| Method | Endpoint                                          | Description                          |
|--------|---------------------------------------------------|--------------------------------------|
| POST   | `/api/w/{slug}/events/`                           | Ingest analytics event               |
| GET    | `/api/w/{slug}/dashboard/summary/`               | Aggregated dashboard metrics (cached)|
| GET    | `/api/w/{slug}/dashboard/timeseries/?period=7d`  | Time-series event counts             |

---

## ⚡ Redis Caching Strategy

```python
# Cache key includes workspace ID for strict isolation
cache_key = f"workspaces:{workspace.id}:dashboard_summary"

# On GET → try Redis first (cache hit returns instantly)
cached = cache.get(cache_key)
if cached:
    return Response(cached)

# On cache miss → compute from PostgreSQL, then store
cache.set(cache_key, data, timeout=900)  # 15-minute TTL

# On new event POST → invalidate cache
cache.delete(cache_key)
```

- Sessions: stored in Redis (`SESSION_ENGINE = 'django.contrib.sessions.backends.cache'`)
- Analytics: cached per-workspace with automatic invalidation on new event ingestion

---

## 🧪 Running Tests

```bash
# Via Docker Compose
docker-compose exec backend python manage.py test

# Tests cover:
# - Mock OAuth Google/GitHub login simulation
# - GET /api/auth/me/ authenticated and anonymous access
# - Workspace CRUD and auto-admin membership
# - Multi-tenant data isolation (403 cross-workspace access)
# - Event ingestion and dashboard summary aggregations
```

---

## 📁 Project Structure

```
multi tenant dashboard/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── insightflow/
│   │   ├── settings.py      # DB, Redis, CORS, auth config
│   │   └── urls.py          # Root URL routing
│   └── analytics/
│       ├── models.py        # User, Workspace, Event, OAuthConnection
│       ├── views.py         # Auth, workspace, analytics API views
│       ├── serializers.py   # DRF serializers
│       ├── permissions.py   # IsWorkspaceMember permission
│       ├── urls.py          # App URL routing
│       └── tests.py         # Test suite
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.js       # Proxy /api → backend:8000
    └── src/
        ├── App.jsx           # Router with protected/public routes
        ├── api/client.js     # Axios with CSRF auto-injection
        ├── context/
        │   └── AuthContext.jsx  # Auth state, workspace management
        ├── components/
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── Login.jsx        # OAuth + simulation login
            ├── OAuthCallback.jsx
            └── Dashboard.jsx    # Metrics, charts, telemetry simulator
```

---

## ⚙️ Environment Variables

| Variable              | Default                          | Description                        |
|-----------------------|----------------------------------|------------------------------------|
| `SECRET_KEY`          | dev key                          | Django secret key                  |
| `DATABASE_URL`        | postgres://postgres@db/insightflow| PostgreSQL connection string       |
| `REDIS_URL`           | redis://redis:6379/0             | Redis connection string            |
| `GOOGLE_CLIENT_ID`    | `google-client-id`               | Real Google OAuth app client ID    |
| `GOOGLE_CLIENT_SECRET`| `google-client-secret`           | Real Google OAuth app secret       |
| `GITHUB_CLIENT_ID`    | `github-client-id`               | Real GitHub OAuth app client ID    |
| `GITHUB_CLIENT_SECRET`| `github-client-secret`           | Real GitHub OAuth app secret       |
| `ENCRYPTION_KEY`      | built-in dev key                 | Fernet key for token encryption    |

---

## 🔄 Configuring Real OAuth (Optional)

To use real Google/GitHub logins instead of the simulation mode:

1. **Google**: Create an OAuth app at [Google Cloud Console](https://console.cloud.google.com) → set redirect URI to `http://localhost:3000/auth/callback/google`
2. **GitHub**: Create an OAuth app at [GitHub Developer Settings](https://github.com/settings/developers) → set redirect URI to `http://localhost:3000/auth/callback/github`
3. Add real credentials to `.env` (copied from `.env.example`)
4. Update `GOOGLE_CLIENT_ID`/`GITHUB_CLIENT_ID` in the Login page `initiateOAuth()` function

---

*Built with Django REST Framework · React/Vite · PostgreSQL · Redis · Docker*
