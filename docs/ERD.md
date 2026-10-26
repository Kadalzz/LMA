# ERD — LMA Learning Management System

Skema lengkap: [`supabase/migrations/`](../supabase/migrations/) (0001 skema & RLS, 0002 kategori pengumuman, 0003 fitur pembelajaran: function, trigger, kalender, bookmark).
Diagram di bawah dirender otomatis oleh GitHub (Mermaid).

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1 (trigger)"

  CATEGORIES ||--o{ COURSES : has
  PROFILES   ||--o{ COURSES : "instructs"
  COURSES    ||--o{ MODULES : has
  MODULES    ||--o{ LESSONS : has

  PROFILES ||--o{ ENROLLMENTS : enrolls
  COURSES  ||--o{ ENROLLMENTS : ""
  PROFILES ||--o{ LESSON_PROGRESS : ""
  LESSONS  ||--o{ LESSON_PROGRESS : ""

  LEARNING_PATHS ||--o{ LEARNING_PATH_COURSES : ""
  COURSES        ||--o{ LEARNING_PATH_COURSES : ""

  COURSES       ||--o{ LIVE_SESSIONS : ""
  LIVE_SESSIONS ||--o{ LIVE_SESSION_REGISTRATIONS : ""
  PROFILES      ||--o{ LIVE_SESSION_REGISTRATIONS : ""

  COURSES     ||--o{ ASSIGNMENTS : ""
  ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : ""
  PROFILES    ||--o{ ASSIGNMENT_SUBMISSIONS : submits

  COURSES        ||--o{ QUIZZES : ""
  QUIZZES        ||--o{ QUIZ_QUESTIONS : ""
  QUIZ_QUESTIONS ||--|| QUIZ_ANSWER_KEYS : "secret"
  QUIZZES        ||--o{ QUIZ_ATTEMPTS : ""
  PROFILES       ||--o{ QUIZ_ATTEMPTS : takes

  PROFILES ||--o{ CERTIFICATES : earns
  COURSES  ||--o{ CERTIFICATES : ""

  PROFILES    ||--o{ DISCUSSIONS : writes
  DISCUSSIONS ||--o{ DISCUSSION_REPLIES : ""
  PROFILES    ||--o{ DISCUSSION_REPLIES : ""

  COURSES  ||--o{ RESOURCES : ""
  PROFILES ||--o{ NOTIFICATIONS : receives
  PROFILES ||--o{ SUPPORT_TICKETS : opens
  PROFILES ||--o{ CALENDAR_EVENTS : owns
  PROFILES ||--o{ DISCUSSION_BOOKMARKS : saves
  DISCUSSIONS ||--o{ DISCUSSION_BOOKMARKS : ""

  PROFILES {
    uuid id PK
    text full_name
    text email
    user_role role "learner | instructor | admin"
    bool is_active
  }
  COURSES {
    uuid id PK
    text title
    text slug UK
    uuid category_id FK
    uuid instructor_id FK
    course_level level
    course_status status "draft | published | archived"
  }
  ENROLLMENTS {
    uuid id PK
    uuid user_id FK
    uuid course_id FK
    enrollment_status status
    numeric progress_percent
  }
  QUIZ_ATTEMPTS {
    uuid id PK
    uuid quiz_id FK
    uuid user_id FK
    jsonb answers
    numeric score
    bool passed
  }
```

## Tabel per modul

| Modul (UI) | Tabel |
|---|---|
| Auth & User Management | `profiles` |
| Courses / My Learning / Course Management | `categories`, `courses`, `modules`, `lessons`, `enrollments`, `lesson_progress` |
| Learning Path | `learning_paths`, `learning_path_courses` |
| Live Session | `live_sessions`, `live_session_registrations` |
| Assignments | `assignments`, `assignment_submissions` |
| Quizzes | `quizzes`, `quiz_questions`, `quiz_answer_keys`, `quiz_attempts` |
| Certificates | `certificates` |
| Discussion | `discussions`, `discussion_replies`, `discussion_bookmarks` |
| Resources | `resources` |
| Dashboard / Notifikasi | `announcements`, `notifications` |
| Help & Support | `help_articles`, `support_tickets` |
| Settings | `app_settings` |
| Calendar | `calendar_events` (event pribadi) + gabungan `live_sessions`, `assignments.due_at`, `quizzes.due_at` |

## Aturan akses (RLS)

- **Learner**: membaca katalog (course *published*), mengelola data miliknya sendiri (enrollment, progress, submission, attempt). Tidak bisa mengisi nilai sendiri, membaca kunci jawaban, atau mengubah role.
- **Instructor** (`is_staff()`): mengelola course, modul, lesson, assignment, quiz, live session, resource, dan menilai.
- **Administrator** (`is_admin()`): semua hal di atas + user management dan settings.

## Storage buckets

| Bucket | Akses |
|---|---|
| `avatars` (public) | upload ke folder `<user_id>/` milik sendiri |
| `course-content`, `resources` | dibaca user login, diunggah staff |
| `submissions` | user hanya folder `<user_id>/` miliknya, staff bisa baca semua |
| `thumbnails` (public) | thumbnail course, live session, learning path — diunggah staff |
