### Table 1: `courses`

| Column | Data Type | Purpose |
| :--- | :--- | :--- |
| **id** | UUID | Unique course ID |
| **organization_id** | UUID | Owning organization |
| **title** | VARCHAR(255) | Course title |
| **description** | TEXT | Course description |
| **category_id** | UUID | Course category |
| **difficulty_level** | VARCHAR(30) | Beginner, Intermediate, Advanced |
| **status** | VARCHAR(20) | Draft, Published, Archived |
| **thumbnail_url** | TEXT | Course thumbnail |
| **created_by** | UUID | Creator's user ID |
| **created_at** | TIMESTAMP | Creation date |
| **updated_at** | TIMESTAMP | Last updated date |
| **published_at** | TIMESTAMP | Publication date |

### Table 2: `course_categories`

| Column | Data Type | Purpose |
| :--- | :--- | :--- |
| **id** | UUID | Unique category ID |
| **organization_id** | UUID | Owning organization |
| **name** | VARCHAR(100) | Category name |
| **description** | TEXT | Category description |
| **is_active** | BOOLEAN | Category availability |

---

## Critical Data Integrity & Security Rules

### 1. Multi-Tenant Constraints & Co-Tenancy Alignment
* **Single Tenant Scope:** A course must belong to exactly one organization (`courses.organization_id` is mandatory).
* **Cross-Table Tenant Matching:** A course category must belong to the exact same organization as the course itself. The `Business Logic Layer` (`CourseValidator`) or a custom database-level trigger must enforce that `courses.organization_id == course_categories.organization_id` during creation and assignment.

### 2. Retention & Soft-Deletion Architecture
* **Protection of Historical Records:** Course records must never be permanently deleted from the database if learners have historical engagement or progress logs (linked via **M06**).
* **State Deactivation:** To remove a course under these conditions, the application must mutate the system state to `status = 'Archived'`, dynamically isolating it from catalog queries while preserving dependencies.

### 3. Mandatory Isolation Protocols
* **Enforced Scoping:** All raw and processed database queries executed inside `CourseRepository` must explicitly filter on `organization_id` context supplied by the user token (**M03**). Multi-tenant isolation must be enforced systematically across all read, update, and search execution paths.
