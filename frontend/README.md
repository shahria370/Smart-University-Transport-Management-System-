# Smart University Transport — Frontend

React + Vite client for the Smart University Transport Management System.

## Structure

```text
src/
├─ api/                 HTTP client
├─ components/          reusable UI and layout
├─ config/              role-based navigation
├─ context/              authentication state
├─ hooks/                reusable hooks
├─ pages/                student/teacher/driver/authority screens
│  └─ admin/             admin-only screens
└─ utils/                formatting helpers
```

The UI is intentionally role-specific. The backend remains the source of truth for authorization.
