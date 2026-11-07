# Module Specification: Course Management (M05)

## **Course Management Module (M05)** 

## Module Metadata

| Field | Details |
| :--- | :--- |
| **Module ID** | M05 |
| **Module Name** | Course Management |
| **Purpose** | Create, view, update, publish, and archive courses |
| **Primary Users** | Organization Admin, Instructor |
| **Database** | PostgreSQL (proposed) |
| **Architecture** | Layered architecture |
| **Dependencies** | M02 (User Management)<br>M03 (Authentication & Authorization)<br>M04 (Media/Asset Library)<br>M06 (Enrollment & Progress Tracking) |

### What this module does: It allows an organization to create and manage courses within its LMS workspace.

### What this module does not do:
- Create lessons and learning materials – M06.
- Enroll learners – M07.
- Track learner progress – M08.
- Create quizzes and assessments – M09.

## Module Architecture (Four-Layer Model)
The module is divided into four logical layers to decouple technical responsibilities and ensure high maintainability:

### 1. Course API Layer
* **Responsibility:** Receives incoming client HTTP requests and returns structured responses.
* **Components:** 
  * `CourseController`

### 2. Business Logic Layer
* **Responsibility:** Applies domain rules, coordinates transactions, and manages complete course life operations.
* **Components:** 
  * `CourseService`
  * `CourseValidator`

### 3. Data Access Layer
* **Responsibility:** Abstracts the underlying data store; reads and writes course data structures.
* **Components:** 
  * `CourseRepository`

### 4. Database Layer
* **Responsibility:** Persists core course informational assets securely.
* **Components / Tables:** 
  * `Courses`
  * `CourseCategories`
 
