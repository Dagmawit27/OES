# API Documentation — College Online Examination System (OES)

Base URL: `/api/v1`

## Standard Response Format

### Successful Response (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "timestamp": "2026-11-01T21:20:00.000Z"
}
```

### Error Response (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`)
```json
{
  "success": false,
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed for one or more fields",
  "path": "/api/v1/resource",
  "timestamp": "2026-11-01T21:20:00.000Z",
  "fieldErrors": [
    {
      "field": "email",
      "rejectedValue": "invalid-email",
      "message": "Email format is invalid"
    }
  ]
}
```

## Implemented Endpoints

### 1. Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/login` | Public | Authenticates credentials, returns JWT tokens and user details, sets `access_token` and `refresh_token` HttpOnly cookies |
| POST | `/refresh` | Public | Validates active refresh token and issues new access token |
| POST | `/logout` | Public | Revokes refresh token in database and clears authentication cookies |
| GET | `/me` | Authenticated | Retrieves current authenticated user profile, roles, and timestamps |
| POST | `/change-password` | Authenticated | Updates user password and invalidates existing refresh tokens |

### 2. User Administration (`/api/v1/users`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | ADMIN | Lists users with dynamic filtering (search, role, active status) and pagination |
| POST | `/` | ADMIN | Creates a new user with BCrypt hashed password and assigned system roles |
| GET | `/{id}` | ADMIN | Retrieves specific user details |
| PUT | `/{id}` | ADMIN | Updates user profile information, role assignments, or active status |
| DELETE | `/{id}` | ADMIN | Soft deletes user (`isActive = false`) and revokes active tokens |

### 3. Academic Structure (`/api/v1/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/departments` | Authenticated | List all departments |
| POST | `/departments` | ADMIN | Create new department |
| PUT | `/departments/{id}` | ADMIN | Update department details |
| DELETE | `/departments/{id}` | ADMIN | Soft deactivates department (`isActive = false`) |
| GET | `/programs` | Authenticated | List all programs |
| POST | `/programs` | ADMIN | Create new academic program |
| DELETE | `/programs/{id}` | ADMIN | Soft deactivates program (`isActive = false`) |
| GET | `/academic-years` | Authenticated | List academic years |
| POST | `/academic-years` | ADMIN | Create academic year |
| GET | `/academic-years/semesters` | Authenticated | List all semesters across academic years |
| GET | `/academic-years/{id}/semesters` | Authenticated | List semesters for an academic year |
| POST | `/academic-years/{id}/semesters` | ADMIN | Create semester under an academic year |
| GET | `/courses` | Authenticated | List courses across departments |
| POST | `/courses` | ADMIN | Create new course |
| PUT | `/courses/{id}` | ADMIN | Update course details |
| DELETE | `/courses/{id}` | ADMIN | Soft deactivates course (`isActive = false`) |
| GET | `/course-offerings` | Authenticated | List active course offerings (filter by semester) |
| GET | `/course-offerings/{id}` | Authenticated | Retrieve specific course offering detail |
| GET | `/course-offerings/{id}/students` | ADMIN, INSTRUCTOR, EXAM_OFFICER | Retrieve enrolled student roster for an offering |
| GET | `/course-offerings/my-assigned` | INSTRUCTOR | List courses taught by authenticated instructor |
| POST | `/course-offerings` | ADMIN | Create course offering linking course, semester, instructor, section |
| DELETE | `/course-offerings/{id}` | ADMIN | Soft deactivates course offering |
| GET | `/students` | ADMIN, EXAM_OFFICER, INSTRUCTOR | List registered students with program associations |
| GET | `/students/my-profile` | STUDENT | Retrieve personal academic profile and degree registration |
| POST | `/students` | ADMIN | Create student profile linked to existing user |
| POST | `/students/import-csv` | ADMIN | Bulk import students via CSV with automatic user creation, duplicate check, and summary |
| GET | `/instructors` | Authenticated | List faculty instructors with employee IDs and departments |
| POST | `/instructors` | ADMIN | Create instructor profile linked to existing user |
| GET | `/enrollments` | ADMIN | List course enrollments (filter by offering) |
| GET | `/enrollments/my-courses` | STUDENT | List courses in which the authenticated student is enrolled |
| POST | `/enrollments` | ADMIN | Enroll student (strictly enforces unique enrollment rule) |
| DELETE | `/enrollments/{id}` | ADMIN | Drop student enrollment |

### 4. Question Bank Module (`/api/v1/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/questions` | INSTRUCTOR, ADMIN, EXAM_OFFICER | Filter and search questions (courseId, bankId, categoryId, type, difficulty, search, pagination) |
| GET | `/questions/{id}` | INSTRUCTOR, ADMIN, EXAM_OFFICER | Retrieve full question details with correct answer keys and explanations |
| GET | `/questions/{id}/student-view` | Authenticated | **CRITICAL SECURITY:** Sanitized student view strictly stripping `isCorrect` markers and explanations |
| POST | `/questions` | INSTRUCTOR, ADMIN | Create a new question with dynamic options and type-specific validation rules |
| PUT | `/questions/{id}` | INSTRUCTOR, ADMIN | Update question with author ownership check and automatic version increment |
| DELETE | `/questions/{id}` | INSTRUCTOR, ADMIN | Soft-archive question with ownership check |
| POST | `/questions/{id}/duplicate` | INSTRUCTOR, ADMIN | Clone an existing question for examination reuse |
| GET | `/question-categories` | Authenticated | List question categories (filterable by course) |
| POST | `/question-categories` | INSTRUCTOR, ADMIN | Create a new question taxonomy category |
| DELETE | `/question-categories/{id}` | INSTRUCTOR, ADMIN | Soft-archive question category |
| GET | `/question-banks` | Authenticated | List question pools across courses |
| GET | `/question-banks/my-banks` | INSTRUCTOR | List question banks authored by the current instructor |
| POST | `/question-banks` | INSTRUCTOR, ADMIN | Create a new question bank for an assigned course |
| DELETE | `/question-banks/{id}` | INSTRUCTOR, ADMIN | Deactivate question bank |

### 5. Examination Creation and Approval Module (`/api/v1/examinations`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/examinations` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Lists examinations with filtering by course offering, status, search, and pagination. Instructors default to their own exams. |
| GET | `/examinations/{id}` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Retrieves complete examination details including questions, marks, and review approval history |
| POST | `/examinations` | INSTRUCTOR, ADMIN | Creates new examination in `DRAFT` status; validates instructor offering assignment, questions, and marks sum |
| PUT | `/examinations/{id}` | INSTRUCTOR, ADMIN | Updates draft or rejected examination with ownership verification and marks validation. Rejects modification of approved exams. |
| POST | `/examinations/{id}/submit` | INSTRUCTOR, ADMIN | Submits draft or rejected examination for approval (`DRAFT`/`REJECTED` -> `SUBMITTED`); validates question count |
| POST | `/examinations/{id}/review` | EXAM_OFFICER, ADMIN | Review decision: `APPROVED` locks exam and generates immutable question snapshots; `REJECTED` requires mandatory feedback comments |
| GET | `/examinations/{id}/approvals` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Retrieves full approval and rejection audit history for an examination |
| DELETE | `/examinations/{id}` | INSTRUCTOR, ADMIN | Deletes draft or rejected examination with author ownership check |

### 6. Examination Scheduling and Student Eligibility Module (`/api/v1/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/schedules` | EXAM_OFFICER, ADMIN, INSTRUCTOR | Paged listing of examination schedules with filters (`courseOfferingId`, `status`, `from`, `to`, pagination) |
| GET | `/schedules/calendar` | EXAM_OFFICER, ADMIN, INSTRUCTOR, STUDENT | Calendar window queries for weekly and monthly timetable grid rendering (`start`, `end`) |
| GET | `/schedules/{id}` | EXAM_OFFICER, ADMIN, INSTRUCTOR, STUDENT | Full schedule details including eligible candidates roster, room info, and official deadline calculation |
| POST | `/schedules` | EXAM_OFFICER, ADMIN | Schedules an approved examination; checks room conflicts; auto-generates eligibility from enrolled students |
| GET | `/schedules/check-conflicts` | EXAM_OFFICER, ADMIN | Dry-run conflict analysis checking room double-booking and student exam overlaps |
| POST | `/schedules/{id}/reschedule` | EXAM_OFFICER, ADMIN | Reschedules exam window/room; verifies conflicts; emits notifications to all enrolled students |
| POST | `/schedules/{id}/cancel` | EXAM_OFFICER, ADMIN | Cancels exam schedule; bars further attempts; notifies all enrolled students with reason |
| POST | `/schedules/{id}/eligibility` | EXAM_OFFICER, ADMIN | Adds individual student eligibility exception to schedule roster |
| PUT | `/schedules/{id}/eligibility/{studentId}` | EXAM_OFFICER, ADMIN | Updates student eligibility status (`ELIGIBLE`, `EXEMPTED`, `BLOCKED`, `INELIGIBLE`) with reason |
| DELETE | `/schedules/{id}/eligibility/{studentId}` | EXAM_OFFICER, ADMIN | Removes student from schedule candidate roster |
| GET | `/schedules/my-schedules` | STUDENT, ADMIN | Student's personalized examination schedule with course details, room, and calculated `effectiveDeadline` |
| GET | `/schedules/my-notifications` | Authenticated | User's examination notification feed (schedule created, rescheduled, cancelled) |
| GET | `/exam-rooms` | Authenticated | Lists physical examination rooms with capacity and active status |
| POST | `/exam-rooms` | ADMIN, EXAM_OFFICER | Registers physical examination room with name, building, and capacity |
| DELETE | `/exam-rooms/{id}` | ADMIN | Soft deactivates examination room |

### 7. Student Examination Execution and Autosave Module (`/api/v1/exam-execution/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/exam-execution/start?scheduleId={id}` | STUDENT, ADMIN | Starts or resumes an examination attempt. Idempotent: verifies active schedule, candidate eligibility, and attempt limits; computes official server deadline; returns sanitized questions and saved responses |
| POST | `/exam-execution/attempts/{id}/answers` | STUDENT, ADMIN | High-reliability atomic autosave endpoint for student answers. Validates attempt ownership, verifies unexpired deadline; records chosen options, written text, or review flag |
| POST | `/exam-execution/attempts/{id}/submit` | STUDENT, ADMIN | Explicit final submission and locking endpoint. Idempotent: transitions attempt to `SUBMITTED`, locks student responses against further edits, and returns submission audit receipt |
| POST | `/exam-execution/attempts/{id}/events` | STUDENT, ADMIN | Student telemetry and proctoring event logger (ingests `TAB_BLUR`, `WINDOW_RESIZED`, `DISCONNECTED`, `RECONNECTED`) |

### 8. Simple Grading and Course-Based Results Management Module (`/api/v1/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/student/results` | STUDENT | Retrieves student's course-based examination results. Groups by enrolled course, shows earned marks out of total (`32.00 / 40.00`) only if published, shows "Not Attempted" when unattempted, and "Pending" while evaluation is in progress. Strictly zero pass/fail logic. |
| GET | `/instructor/exams/{id}/results` | INSTRUCTOR, ADMIN | Retrieves complete enrolled student results roster for an examination with attempt status, grading status, publication status, and earned marks. |
| GET | `/exam-officer/exams/{id}/results` | EXAM_OFFICER, ADMIN | Exam Officer roster view showing candidate eligibility, submission state, grading completion, and publication controls. |
| GET | `/instructor/attempts/{id}/grading` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Candidate attempt grading canvas: lists all questions, candidate submitted responses, correct option keys, auto-graded tags, awarded marks, and feedback notes. |
| PUT | `/instructor/attempts/{id}/grades` | INSTRUCTOR, ADMIN | Saves draft evaluations and feedback without completing grading (`IN_PROGRESS`). Enforces non-negative marks and question maximum mark bounds. |
| POST | `/instructor/attempts/{id}/complete-grading` | INSTRUCTOR, ADMIN | Finalizes attempt evaluation (`COMPLETED`). Validates that all questions have non-null awarded marks, computes cumulative score, and locks against unversioned direct edits. |
| POST | `/exam-officer/results/{id}/publish` | EXAM_OFFICER, ADMIN | Authorizes and publishes a completed examination result to the candidate portal (`PUBLISHED`). Barred on incomplete or unattempted exams. |
| POST | `/exam-officer/exams/{id}/publish-all` | EXAM_OFFICER, ADMIN | Batch-publishes all completed examination results for an exam. Returns count of newly published student records. |
| POST | `/instructor/results/{id}/correct` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Audited correction for published results. Requires new earned marks and mandatory justification reason; creates permanent `ResultCorrectionAudit` record. |
| GET | `/results/export?examId={id}` | INSTRUCTOR, EXAM_OFFICER, ADMIN | Exports RFC 4180 compliant CSV spreadsheet of examination candidate roster, scores, and publication status. |

### 9. WebSocket Notifications and Real-Time Examination Monitoring Module (Milestone 11)

#### STOMP Over WebSocket Infrastructure
- **Handshake Endpoint:** `/ws` (supports native WebSocket and SockJS fallback).
- **Application Destination Prefix:** `/app`
- **User Destination Prefix:** `/user` (translated to private session queues).
- **Broker Destinations:** `/topic`, `/queue`
- **Authentication:** Validated via `WebSocketAuthChannelInterceptor` on STOMP `CONNECT` using JWT token in `Authorization: Bearer <token>` or `token` header.
- **Topic Authorization:**
  - `/topic/monitoring/schedules/{scheduleId}`: Restricted to `ROLE_EXAM_OFFICER` and `ROLE_ADMIN`.
  - `/topic/notifications/announcements`: Global broadcast topic for all authenticated users.
  - `/user/queue/notifications`: Private student/user notification destination; verified against principal.

#### REST Endpoints (`/api/v1/*`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/notifications` | Authenticated | Paged listing of notifications for authenticated user (`unreadOnly`, pagination). |
| GET | `/notifications/recent` | Authenticated | Retrieves recent 20 notifications for quick notification bell dropdown display. |
| GET | `/notifications/unread-count` | Authenticated | Returns current unread notification count badge value (`{ unreadCount: N }`). |
| PUT | `/notifications/{id}/read` | Authenticated | Marks an individual notification as read. Verifies recipient user ownership. |
| PUT | `/notifications/read-all` | Authenticated | Marks all unread notifications of the authenticated user as read in a single transactional batch. |
| POST | `/notifications/announcements` | EXAM_OFFICER, ADMIN | Broadcasts formal system announcement to all active users or candidate rosters; persists notifications and dispatches via STOMP. |
| GET | `/monitoring/schedules` | EXAM_OFFICER, ADMIN, INSTRUCTOR | Summary overview of all active, ongoing, and scheduled examination sessions for invigilator entry. |
| GET | `/monitoring/schedules/{id}/snapshot` | EXAM_OFFICER, ADMIN, INSTRUCTOR | Authoritative state snapshot of an active exam sitting: live metrics counters, full candidate roster, time tracking, question progress, and 50 recent proctoring events. Used for dashboard initialization and post-reconnection reconciliation. |
| POST | `/monitoring/schedules/{id}/announcement` | EXAM_OFFICER, ADMIN | Dispatches an urgent live invigilation announcement specifically to all candidates currently sitting for this exam. |

### 10. System Health & Diagnostics (`/api/v1/health`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | Verifies PostgreSQL connection, database version, and migration records |
| POST | `/test-validation` | Public | Validates request payload and verifies structured `fieldErrors` response |
| GET | `/test-error/{type}` | Public | Tests status codes (`not-found`, `duplicate`, `business-rule`, `unauthorized`) |
