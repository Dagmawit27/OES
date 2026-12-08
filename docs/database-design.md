# Database Design — College Online Examination System (OES)

## Database Engine
- **RDBMS:** PostgreSQL 18.4
- **Database Name:** `oes_db`
- **Migration Tool:** Flyway (`src/main/resources/db/migration`)

## Migration History
| Migration Version | Description | Target Tables | Status |
|-------------------|-------------|---------------|--------|
| `V1__init_schema.sql` | Health & initial schema setup | `system_health_check` | Applied & Verified |
| `V2__create_users_and_roles.sql` | User accounts, roles, and tokens | `users`, `roles`, `user_roles`, `refresh_tokens` | Applied & Verified |
| `V3__create_academic_entities.sql` | Departments, programs, academic years, semesters, courses, instructors, students, course offerings, enrollments | `departments`, `programs`, `academic_years`, `semesters`, `courses`, `instructors`, `students`, `course_offerings`, `enrollments` | Applied & Verified |
| `V4__create_question_bank.sql` | Question categories, banks, questions, options | `question_categories`, `question_banks`, `questions`, `question_options` | Applied & Verified |
| `V5__create_examinations.sql` | Exams, questions snapshot, approvals | `examinations`, `exam_questions`, `exam_approvals` | Applied & Verified |
| `V6__create_exam_schedules.sql` | Physical rooms, schedules, eligibility, notifications | `exam_rooms`, `exam_schedules`, `exam_eligibilities`, `exam_notifications` | Applied & Verified |
| `V7__create_exam_attempts.sql` | Attempts, answers, event logs | `exam_attempts`, `student_answers`, `student_answer_options`, `exam_events` | Applied & Verified |
| `V8__create_results_and_grading.sql` | Results, grade details, correction audit | `exam_results`, `grade_details`, `result_correction_audits` | Applied & Verified |
| `V9__create_audit_logs.sql` | Security and audit trail | `audit_logs` | Planned (Milestone 12) |

## Seeded Academic Entities
- **Departments:**
  - `CSIT` — Computer Science and Information Technology
  - `MATH` — Mathematics and Statistics
- **Programs:**
  - `BSCS` — Bachelor of Science in Computer Science
  - `BSSE` — Bachelor of Science in Software Engineering
- **Academic Year:** `2025-2026` (is_current: true)
- **Semester:** `Fall 2025` (number: 1, is_current: true)
- **Courses:**
  - `CS101` — Introduction to Computer Science (3 Cr)
  - `CS201` — Data Structures & Algorithms (4 Cr)
- **Instructor Assignment:** `INS-001` (Lead Instructor) assigned to `CS101`, Section A
- **Student Enrollment:** `STU-2025-001` (Alex Student) actively enrolled in `CS101`, Section A


## Question Bank Entities (Milestone 6)
- **`question_categories`:** Course-scoped or global taxonomy tags (`code`, `name`, `description`). Seeded `CAT-PROG`, `CAT-DS`, `CAT-ARCH`.
- **`question_banks`:** Instructor-curated repository of questions linked to courses (`name`, `course_id`, `created_by`). Seeded `CS101-MIDTERM-QB`.
- **`questions`:** Core question records supporting versioning (`version`), difficulty (`EASY`, `MEDIUM`, `HARD`), marks (`default_marks`), type (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`, `ESSAY`), and teacher explanation. Seeded 5 questions for `CS101` across all 5 types.
- **`question_options`:** Individual choices (`option_text`, `option_order`, `is_correct`, `explanation`). Correct answers are strictly isolated and never returned to students through examination endpoints.

## Examination Creation & Approval Entities (Milestone 7)
- **`examinations`:** Core assessment entity linking course offerings and instructors. Fields: `title`, `description`, `instructions`, `course_offering_id`, `created_by`, `duration_minutes`, `total_marks`, `passing_marks`, `randomize_questions`, `randomize_options`, `attempt_limit`, `negative_marking_enabled`, `negative_mark_value`, `status` (`DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED`, `SCHEDULED`, `ONGOING`, `COMPLETED`, `CANCELLED`), `version`, `created_at`, `updated_at`.
- **`exam_questions`:** Junction linking examinations to questions with explicit ordering and marks weightage. Contains `question_snapshot` (TEXT storing serialized JSON of the question, options, and verified answer keys upon approval, guaranteeing complete immutability against subsequent question bank alterations).
- **`exam_approvals`:** Formal audit log for examination review workflows. Fields: `examination_id`, `reviewer_id` (Exam Officer / Administrator), `decision` (`APPROVED`, `REJECTED`), `comments` (mandatory on rejection), `reviewed_at`.

## Examination Scheduling & Student Eligibility Entities (Milestone 8)
- **`exam_rooms`:** Physical examination venues with capacity limits and active status (`name`, `building`, `capacity`, `is_active`). Seeded `Lab 201 - Computer Center`, `Lecture Hall 101`, `Auditorium Main`.
- **`exam_schedules`:** Scheduled examination sittings. Fields: `examination_id`, `scheduled_start_at`, `scheduled_close_at`, `duration_minutes`, `room_id`, `timezone`, `status` (`SCHEDULED`, `ONGOING`, `COMPLETED`, `CANCELLED`, `RESCHEDULED`), `instructions`, `created_by`. Validated with constraints: `scheduled_close_at > scheduled_start_at` and `duration_minutes > 0`.
- **`exam_eligibilities`:** Authorized candidate roster linking schedules to students. Fields: `schedule_id`, `student_id`, `eligibility_status` (`ELIGIBLE`, `INELIGIBLE`, `EXEMPTED`, `BLOCKED`), `reason`. Enforces unique constraint `(schedule_id, student_id)`.
- **`exam_notifications`:** Audit and messaging ledger for candidates when examinations are scheduled, rescheduled, or cancelled. Fields: `schedule_id`, `user_id`, `event_type`, `title`, `message`, `is_read`.
- **Server-Authoritative Attempt Deadline Rule:**
  $$\text{effectiveDeadline} = \min(\text{attemptStart} + \text{durationMinutes}, \text{scheduledCloseAt})$$
  Ensures candidates starting close to window close cannot exceed the hard closing deadline.

## Examination Execution & Autosave Entities (Milestone 9)
- **`exam_attempts`:** Tracks an individual student's examination sitting. Fields: `examination_id`, `schedule_id`, `student_id`, `attempt_number`, `started_at`, `deadline_at`, `submitted_at`, `status` (`IN_PROGRESS`, `SUBMITTED`, `EXPIRED`, `ABANDONED`), `last_activity_at`, `total_score`, `is_graded`, `version`, `created_at`, `updated_at`. Includes unique partial index `idx_uq_active_attempt` guaranteeing exactly one active `IN_PROGRESS` attempt per student and schedule.
- **`student_answers`:** Atomic per-question answer autosave records. Fields: `attempt_id`, `exam_question_id`, `answer_text`, `is_flagged`, `saved_at`, `version`. Enforces unique constraint `uq_attempt_question` on `(attempt_id, exam_question_id)` to eliminate race conditions and duplicates.
- **`student_answer_options`:** Junction table recording selected option IDs for `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, and `TRUE_FALSE` questions. Cascade-managed via Hibernate orphan removal directly on `student_answers`. Enforces unique constraint `uq_answer_option` on `(student_answer_id, question_option_id)`.
- **`exam_events`:** Proctoring and audit telemetry ledger tracking client lifecycle events: `STARTED`, `ANSWER_SAVED`, `QUESTION_FLAGGED`, `TAB_BLUR`, `WINDOW_RESIZED`, `DISCONNECTED`, `RECONNECTED`, `SUBMITTED`, `AUTO_SUBMITTED_EXPIRED`. Fields: `attempt_id`, `event_type`, `payload`, `ip_address`, `user_agent`, `created_at`.
- **Strict Information Security Policy:** Under no circumstances are correct answer indicators (`is_correct`) or teacher explanations delivered to students during exam execution. Question options are served strictly through sanitized delivery projections.

## Simple Grading & Results Management Entities (Milestone 10)
- **`exam_results`:** Cumulative marks record for a student on an examination. Fields: `id`, `examination_id`, `student_id`, `attempt_id` (nullable), `earned_marks` (`NUMERIC(7,2)`, nullable until grading is completed), `total_marks` (`NUMERIC(7,2)`), `grading_status` (`PENDING`, `IN_PROGRESS`, `COMPLETED`), `publication_status` (`DRAFT`, `PUBLISHED`), `graded_by`, `graded_at`, `published_by`, `published_at`, `version`, `created_at`, `updated_at`. Enforces unique constraint `(examination_id, student_id)`.
- **`grade_details`:** Itemized question-level awarded marks and feedback. Fields: `id`, `exam_result_id`, `exam_question_id`, `student_answer_id` (nullable), `awarded_marks` (`NUMERIC(6,2)`, nullable until evaluated; `0.00` is a distinct earned score), `maximum_marks` (`NUMERIC(6,2)`, nullable if exam question omitted points), `feedback` (TEXT), `is_auto_graded` (BOOLEAN), `graded_by`, `graded_at`, `created_at`, `updated_at`. Enforces constraint `awarded_marks >= 0` and uniqueness on `(exam_result_id, exam_question_id)`.
- **`result_correction_audits`:** Immutable trail of post-publication mark alterations. Fields: `id`, `exam_result_id`, `corrected_by`, `previous_earned_marks`, `new_earned_marks`, `reason` (mandatory), `corrected_at`.
- **Strict Business Constraints:**
  - **Zero Pass/Fail Concept:** No pass/fail thresholds, statuses, or labels exist in the database or schema.
  - **Dynamic "Not Attempted":** Students enrolled in a course offering without an exam attempt are never assigned an artificial zero or blank result record. They are computed dynamically as "Not Attempted".
  - **NULL vs Zero Preservation:** Unanswered or ungraded questions retain `awarded_marks = NULL`. Zero marks (`0.00`) is explicitly preserved as an awarded score.

## WebSocket Real-Time Monitoring & Notification Model (Milestone 11)
- **Real-Time Notification Pipeline:**
  - Persisted in `exam_notifications` table (`id`, `schedule_id`, `user_id`, `event_type`, `title`, `message`, `is_read`, `created_at`).
  - Supported Event Types: `EXAM_SCHEDULED`, `EXAM_RESCHEDULED`, `EXAM_CANCELLED`, `EXAM_INSTRUCTIONS_UPDATED`, `EXAM_STARTING`, `EXAM_DEADLINE_APPROACHING`, `EXAM_SUBMITTED`, `EXAM_COMPLETED`, `RESULTS_PUBLISHED`, `ANNOUNCEMENT`.
  - Dispatched in real time to user queues via STOMP: `/user/queue/notifications`.
  - Global announcements dispatched via topic: `/topic/notifications/announcements`.
- **Live Invigilation & Proctoring Monitoring Channel:**
  - Destination: `/topic/monitoring/schedules/{scheduleId}`.
  - Authorized Roles: `ROLE_EXAM_OFFICER` and `ROLE_ADMIN` strictly enforced via `WebSocketAuthChannelInterceptor`.
  - Authoritative State Reconciliation: Powered by `GET /api/v1/monitoring/schedules/{scheduleId}/snapshot` to guarantee complete recovery from network disconnections without data divergence.
  - Telemetry Telemetry Ingestion: Streams real-time `ExamEvent` items (`STARTED`, `ANSWER_SAVED`, `TAB_BLUR`, `WINDOW_RESIZED`, `DISCONNECTED`, `RECONNECTED`, `SUBMITTED`, `AUTO_SUBMITTED_EXPIRED`) with candidate identifiers, timestamps, and payload descriptions.




