# M01 & M02 — Platform Administration & Organization (Tenant) Management

**LLD Reference:** `Designs/Low Level Design/M01-Platform_or_System_Administration` & `M02-Organization_Tenant_Management`  
**Current Phase:** Complete (Production V1.0)

---

## M01 — Platform Administration (`PLATFORM_ADMIN`)
**Frontend:** `frontend/src/modules/platform-admin/` (`/platform-admin/*`)  
**Backend:** `backend/modules/platform-admin/` (`/api/v1/platform-admin/*`)  
**Database:** `database/schema/008_platform_admin_module.sql`

### Capabilities & Pages
- **PlatformDashboard.jsx**: Global KPIs (total organizations, users, courses, revenue), trend charts, and alerts.
- **OrganizationManagement.jsx** & **OrganizationDetailPage.jsx**: Onboard, suspend, activate, and inspect tenant organizations.
- **UserManagement.jsx** & **UserProfilePage.jsx**: Cross-tenant user governance, role assignment, and password resets.
- **CourseOversight.jsx** & **CourseDetailPage.jsx**: Review and moderate courses across all organizations.
- **SubscriptionManagement.jsx**: Manage plans (`Starter`, `Growth`, `Enterprise`) and assign tenant subscriptions.
- **AnalyticsReports.jsx**: Platform-wide growth and engagement metrics.
- **AuditLogs.jsx**: Security and administrative action audit trail.
- **NotificationsPage.jsx**, **PlatformSettings.jsx**, **AdminProfilePage.jsx**: Global alerts, security/appearance configuration, and admin profile.

---

## M02 — Organization / Tenant Management (`ORG_ADMIN`)
**Frontend:** `frontend/src/modules/organization/` (`/organization/*`)  
**Backend:** `backend/routes/organizationRoutes.js` (`/api/v1/organizations/*`)  
**Database:** `database/schema/001_initial_schema.sql`, `007_organization_module_extensions.sql`

### Capabilities & Pages
- **OrganizationDashboard.jsx**: Tenant KPIs, enrollment trends, learner progress, pending approvals, and activity feed.
- **BatchManagement.jsx** & **BatchDetailsPage.jsx** *(Extended beyond LLD)*: Cohort/batch creation, instructor assignment, and learner roster management.
- **Announcements.jsx** *(Extended beyond LLD)*: Organization-wide announcements and history.
- **OrganizationSettings.jsx** & **ProfileSettings.jsx**: White-label tenant branding (`Horizon`, `MedCore`, `Apex`), domain config, and admin profile.
