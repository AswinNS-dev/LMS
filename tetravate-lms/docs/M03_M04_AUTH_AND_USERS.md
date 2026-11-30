# M03 & M04 — Authentication, Authorization & User Management

**LLD Reference:** `Designs/Low Level Design/M03-Authentication_Authorization` & `M04-User_Management`  
**Current Phase:** Complete (Production V1.0)

---

## M03 — Authentication & Role-Based Access Control (RBAC)
**Frontend:** `frontend/src/pages/LoginPage.jsx`, `RegisterOrganizationPage.jsx`, `ForgotPasswordPage.jsx`, `frontend/src/hooks/useAuth.jsx`, `frontend/src/components/RequireRole.jsx`  
**Backend:** `backend/routes/authRoutes.js`, `backend/controllers/authController.js`, `backend/services/authService.js`, `backend/middleware/authMiddleware.js`, `backend/utils/auth.js`

### Security Model
- **Password Hashing:** `scrypt` with 16-byte random salt (`salt:hash`) and timing-safe comparison.
- **Session Tokens:** Signed HS256 JWT tokens carrying `sub` (user ID), `email`, `role`, and `organizationId`.
- **RBAC Middleware:** `authenticate`, `authorizeRoles(...roles)`, and `requireTenant` enforce strict role and tenant isolation on every protected endpoint.
- **Frontend Route Guards:** `RequireRole`, `InstructorRoute`, and `RequireLearner` block unauthorized role access and prevent back-navigation leaks.

---

## Demo Database Modes (`DEMO_DB_MODE` in `backend/.env`)
- **`DEMO_DB_MODE=1`**: Connects to PostgreSQL/Supabase (`DATABASE_URL`), automatically falling back to SQLite3 Demo DB 1 (`backend/data/tetravate_demo.db`) if unreachable.
- **`DEMO_DB_MODE=2`**: Uses SQLite3 Demo DB 2 (`backend/data/tetravate_demo_replica.db`), an exact relational replica of the full schema (`001`–`008`) with real relational tables (no mocked arrays).

### 4 Role Demo Accounts (Distinct Passwords)
| Role | Email | Password |
| --- | --- | --- |
| `PLATFORM_ADMIN` | `platform@tetravate.local` | `Platform@2026` |
| `ORG_ADMIN` | `admin1@tetravate.local` | `OrgAdmin@2026` |
| `INSTRUCTOR` | `instructor1a@tetravate.local` | `Instructor@2026` |
| `LEARNER` | `learner1a@tetravate.local` | `Learner@2026` |

---

## M04 — User Management
- **Org Admin:** `UserManagement.jsx`, `UserProfilePage.jsx`, `InstructorManagement.jsx`, `InstructorProfilePage.jsx`, `LearnerManagement.jsx`, `LearnerProfilePage.jsx`.
- **Instructor:** `MyLearners.jsx`, `LearnerDetails.jsx`, `MyProfile.jsx`.
- **Learner:** `ProfilePage.jsx`, `SettingsPage.jsx`.
