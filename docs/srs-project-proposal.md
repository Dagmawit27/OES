# SOFTWARE REQUIREMENTS SPECIFICATION & PROJECT PROPOSAL
## UNIVERSITY ONLINE EXAMINATION SYSTEM
### A Next.js & Spring Boot, Role-Controlled Digital Examination Platform

**PREPARED FOR**
**GUZARA COLLEGE**

Prepared: 10 November 2026  
Document version: 1.0  
CONFIDENTIAL — FOR EVALUATION AND COMMERCIAL DISCUSSION

---

## Document control

| Field | Description |
| :--- | :--- |
| **Document title** | Software Requirements Specification & Project Proposal |
| **Project** | Online Examination System (College OES) |
| **Client / intended customer** | Guzara College |
| **Document version** | 1.0 |
| **Date** | 10 November 2026 |
| **Prepared by** | Yeabsra.A & Mahilet.M |
| **Status** | Proposal for review, scope confirmation and commercial negotiation |
| **Classification** | Confidential — intended for Guzara College management and authorized reviewers |

---

## Contents

1. Executive summary
2. Project overview and objectives
3. Scope and boundaries
4. Stakeholders and user roles
5. Functional requirements
6. Non-functional requirements
7. Examination rules and workflows
8. Data and information requirements
9. Technical architecture and technology stack
10. Security, privacy and integrity controls
11. Deployment, operations and backup
12. Testing and acceptance criteria
13. Implementation plan and deliverables
14. Cost estimation and budget
15. Assumptions, risks and dependencies
16. Warranty, maintenance and support
17. Approval and sign-off

---

## 1. Executive summary

The Online Examination System (College OES) is a custom web-based examination and academic assessment platform built on a modular **Next.js + Spring Boot** architecture. It provides a structured, role-controlled digital space where administrators organize academic units, instructors author question banks and grade submissions, exam officers approve, schedule, proctor, and publish assessments, and students complete timed examinations online.

The proposed Guzara College deployment uses a centralized platform with strict role-based access control for **System Administrators**, **Exam Officers**, **Instructors**, and **Students**. It supports controlled examination sessions governed by a 3-passcode entry/resume security sequence, independent server-synchronized active countdown timers, periodic autosave and heartbeat monitoring, randomized questions and answer options, automated objective grading, manual subjective grading, audit-trailed grade corrections, and institutional reporting.

The supplied baseline is currently branded as **"College OES"** with sample institutional test data (`college.edu` demonstration accounts). For a Guzara College delivery, the institution-specific name, logo, visual styling, academic catalog, user accounts, policies, and production secrets must be replaced with Guzara College-approved information. The current build should be treated as a demonstration baseline requiring production hardening and validated institutional data prior to live deployment.

### Value to Guzara College
- Centralizes academic offerings, question banks, exam scheduling, room conflict detection, and result governance.
- Enforces separation of duties between Instructors (authoring/grading) and Exam Officers (approval, scheduling, live monitoring, and result publication).
- Eliminates manual marking effort for objective questions (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`) while providing structured manual grading for `SHORT_ANSWER` and `ESSAY` items.
- Protects candidate exam time during network interruptions using server-authoritative active timers and invigilator-issued 3-passcode resume verification.
- Delivers an interactive course-grouped student results experience with question-by-question answer key review unlocked strictly upon Exam Officer publication.

---

## 2. Project overview and objectives

### 2.1 Project description
The system is a full-stack modular web application built with **Next.js 16 (React 19 + Tailwind CSS v4)** on the frontend and **Spring Boot 4.1 (Java 25)** on the backend, backed by **PostgreSQL**, **Redis 7**, **Flyway** database migrations, and **STOMP WebSockets**, containerized with **Docker Compose**. Academic entities are structured around departments, programs, academic years, semesters, courses, and sectioned course offerings. Students are enrolled in course offerings or registered via exam eligibility rosters to sit scheduled examinations.

### 2.2 General objective
To provide Guzara College with a secure, resilient, and role-controlled online examination platform that governs the complete examination lifecycle—from question authoring and officer approval to scheduling, monitored execution, grading, and verified result publication.

### 2.3 Specific objectives
- Digitize the organization of departments, programs, academic years, semesters, courses, course offerings, rooms, users, and enrollments.
- Provide dedicated, role-guarded portals and permissions for Administrators, Exam Officers, Instructors, and Students.
- Enable Instructors to maintain categorized question banks (including LaTeX/mathematical rendering) and submit draft examinations for formal review.
- Enable Exam Officers to approve examinations, schedule sittings with automatic room and student conflict checks, configure 3-passcode access sequences, monitor live attempts over WebSockets, and authorize result publication.
- Allow eligible students to take timed examinations with frequent answer autosave, active-time preservation during connection drops, and instant completion receipts.
- Automatically grade objective questions (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`), support instructor manual grading (`SHORT_ANSWER`, `ESSAY`), maintain immutable result correction audits, and export results in CSV format.

---

## 3. Scope and boundaries

### 3.1 Included in the proposed scope
- Rebrand the Next.js frontend (`College OES`) for Guzara College using approved logos, institution name, colors, and login-page content.
- Configure the academic hierarchy: departments, academic programs, academic years, semesters, courses, course offerings, and physical/online examination rooms.
- Configure and verify the four implemented system roles (`ROLE_ADMIN`, `ROLE_EXAM_OFFICER`, `ROLE_INSTRUCTOR`, `ROLE_STUDENT`) and their route/API permission guards.
- Set up user accounts, student CSV bulk import (`/api/v1/students/import-csv`), course enrollments, and initial examination datasets.
- Configure examination workflows: 5 question types, question/option randomization, 3-passcode start/resume controls, server timers, heartbeat disconnect pauses, and student eligibility management.
- Configure grading, manual evaluation screens, Exam Officer result publication, CSV export, and audit correction workflows.
- Configure `Africa/Addis_Ababa` (or college-confirmed institutional time zone) consistently across backend scheduling and frontend calendars.
- Deploy PostgreSQL, Redis, Spring Boot API, Next.js frontend, and Nginx reverse proxy using Docker Compose, subject to infrastructure review.
- Provide administrator, exam officer, and instructor training, technical documentation, and operational handover.

### 3.2 Not included unless separately agreed
- Native Android or iOS mobile applications.
- Webcam video streaming, biometric identity verification, Safe Exam Browser lockdown enforcement, or AI-based cheating detection (beyond the platform's built-in heartbeat, connection-pause, and tab-blur event telemetry).
- External integrations with third-party student information systems (SIS), ERP/finance systems, LDAP/SSO identity providers, or payment gateways.
- External SMS gateways or SMTP email/OTP password-reset delivery services (notifications in the current baseline are delivered in-app and via WebSockets).
- Offline examination-taking or automatic synchronization from completely disconnected client devices.
- Procurement of physical servers, UPS devices, campus networking equipment, or internet connectivity.
- Cleansing and migration of large legacy historical student, course, or transcript datasets beyond agreed CSV/structured import templates.
- Additional custom question types (e.g., interactive drawing, audio/video recording, or external code-execution sandboxes) beyond the five implemented types (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`, `ESSAY`).
- Legal, regulatory, or institutional policy certification.

### 3.3 Demo baseline versus production delivery

| Area | Current demo description | Production action before go-live |
| :--- | :--- | :--- |
| **Branding** | "College OES" generic branding and styling | Replace with Guzara College-approved logo, name, and visual assets with written authorization. |
| **Data** | Sample `college.edu` users, seed departments, and demo exams | Remove demo records; load verified Guzara College departments, programs, users, and courses via admin/CSV import. |
| **Roles** | Four-role RBAC (`ADMIN`, `EXAM_OFFICER`, `INSTRUCTOR`, `STUDENT`) | Audit route and API endpoint `@PreAuthorize` rules against Guzara College governance policies. |
| **Exams** | Configurable durations, 3-passcode sequence, randomized items, `Africa/Addis_Ababa` window ending `23:59:59` | Confirm college exam policies, passcode distribution rules, heartbeat timeout thresholds, and auto-submit behavior. |
| **Email / Alerts** | In-app notifications and real-time WebSocket alerts; no external SMTP email | Confirm administrator-led password resets or scope an external SMTP/SMS provider as a separate enhancement. |
| **Infrastructure** | Local/Docker Compose setup (`localhost:3000` & `8080`, PostgreSQL + Redis) | Size, containerize, configure Nginx SSL/HTTPS, harden firewall rules, and load-test the production host. |
| **Security** | JWT (HMAC-SHA256) in HttpOnly cookies/headers, BCrypt passwords, `MAX_FAILED_ATTEMPTS=5` passcode lockout | Replace default `JWT_SECRET`, enable `JWT_COOKIE_SECURE=true` over HTTPS, rotate DB credentials, and run vulnerability checks. |

---

## 4. Stakeholders and user roles

The college will nominate an institutional system owner and representatives from academic administration, examination management, departments, teaching staff, and IT. These stakeholders will approve the academic hierarchy, access boundaries, examination rules, and go-live readiness.

| Role | Primary responsibilities | Access boundary |
| :--- | :--- | :--- |
| **System Administrator (`ROLE_ADMIN`)** | Manage global system configuration, user accounts and roles; administer departments, programs, academic years, semesters, courses, course offerings, enrollments, and bulk CSV student imports. | System-wide administrative control (restricted from tampering with live exam answers). |
| **Exam Officer (`ROLE_EXAM_OFFICER`)** | Review and approve/reject instructor-submitted examinations; configure exam rooms; create schedules with conflict checks; manage student eligibility; monitor live sittings via WebSockets; and publish/audit-correct final results. | Institutional examination scheduling, monitoring, and publication workflow. |
| **Instructor (`ROLE_INSTRUCTOR`)** | Author categorized questions in the Question Bank; compose and submit examinations for officer approval; manually grade subjective answers (`SHORT_ANSWER`, `ESSAY`); review course rosters and export marks. | Assigned course offerings, own questions, and assigned examinations only. |
| **Student (`ROLE_STUDENT`)** | View academic profile and registered courses; browse exam schedule calendar; enter proctor passcodes to start/resume exams; submit responses; view completed course exam history and answer-key reviews once published. | Own account, registered courses, eligible attempts, and published results only. |

### 4.1 Role governance requirements
- Each account must have a unique institutional email identifier (and unique registration/staff ID for students/instructors).
- Users must not be able to escalate their own role or invoke API endpoints unauthorized for their JWT authorities (`@PreAuthorize` enforcement).
- Instructor permissions must be restricted to courses and offerings assigned to them (`CourseOffering.instructor`).
- Instructors cannot bypass Exam Officer approval to schedule or publish results directly.
- Students must not access other students' profiles, exam attempts, answers, or unpublished marks (strict student-ownership enforcement).
- Post-publication mark modifications must require an authorized correction workflow with mandatory reason logging in `ResultCorrectionAudit`.

---

## 5. Functional requirements

The following requirements define the expected system behavior. Priority: **Must** = required for initial acceptance; **Should** = important operational capability; **Could** = optional future enhancement.

### 5.1 Authentication and account management

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-01** | The system shall authenticate users using registered email and BCrypt-hashed passwords and issue short-lived JWT access tokens (15 min) with refresh tokens (7 days). | Must |
| **FR-02** | The system shall support the four defined roles: System Administrator, Exam Officer, Instructor, and Student. | Must |
| **FR-03** | The system shall restrict frontend routes (`ProtectedRoute`) and REST/WebSocket endpoints (`@PreAuthorize`) according to the authenticated user's role and ownership scope. | Must |
| **FR-04** | Authorized Administrators shall create, update, activate, and deactivate user accounts with paginated search and role filtering. | Must |
| **FR-05** | The system shall prevent duplicate email addresses and duplicate student registration / instructor staff IDs, validating all DTO inputs via Bean Validation. | Must |
| **FR-06** | Administrators shall manage account resets/updates securely within the admin user portal when external email delivery is not configured. | Must |
| **FR-07** | The system shall support explicit logout/refresh-token revocation and automatic session refresh/expiry on token timeout. | Must |

### 5.2 Academic structure management

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-08** | System Administrators shall create and manage academic years, semesters, and institutional exam rooms (`ExamRoom`). | Must |
| **FR-09** | System Administrators shall create and manage departments and academic degree programs linked to departments. | Must |
| **FR-10** | The system shall associate student profiles with their academic department, program, registration number, and enrollment year. | Must |
| **FR-11** | System Administrators shall create courses (unique code, title, credit hours, department) and sectioned course offerings assigned to a semester and instructor. | Must |
| **FR-12** | The system shall enforce referential integrity via relational constraints so academic records cannot be deleted or altered inconsistently across active exams. | Must |
| **FR-13** | Administrators shall enroll and drop students in course offerings, and students added to an exam eligibility roster shall be synced with the offering enrollment automatically. | Must |

### 5.3 Course and teaching management

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-14** | Instructors shall view and manage only courses and course offerings assigned to them (`GET /api/v1/course-offerings/my`). | Must |
| **FR-15** | Instructors shall create, organize by category, and manage questions in the Question Bank supporting LaTeX mathematical formatting. | Must |
| **FR-16** | The system shall display enrolled students and exam candidate rosters to authorized Instructors, Exam Officers, and Administrators. | Must |
| **FR-17** | Instructors shall not delete submitted student exam attempts, alter active schedule windows, or modify results after Exam Officer publication directly. | Must |
| **FR-18** | Authorized Administrators shall reassign course offering ownership from one instructor to another via course offering administration. | Should |

### 5.4 Examination creation, approval, and scheduling

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-19** | Instructors shall create examinations within assigned course offerings, attach questions with mark allocations, and configure total/passing marks. | Must |
| **FR-20** | Each examination shall follow a formal status lifecycle (`DRAFT` → `SUBMITTED` → `APPROVED` / `REJECTED` → `SCHEDULED`), requiring Exam Officer review and approval. | Must |
| **FR-21** | Exam Officers shall schedule approved examinations by selecting date, start time, college time zone (`Africa/Addis_Ababa`), physical/online room, and candidate instructions. | Must |
| **FR-22** | Each schedule shall enforce a distinct **3-passcode security configuration** (Passcode 1 for initial start; Passcode 2 for first resume; Passcode 3 for subsequent resumes), stored as BCrypt hashes. | Must |
| **FR-23** | The scheduling engine shall run dry-run conflict checks for room double-booking and eligible student schedule overlaps, supporting individual student eligibility overrides. | Must |
| **FR-24** | Exam Officers and Students shall inspect scheduled examinations using a clean list view paired with an interactive month calendar supporting single-day and date-range (`Day X – Day Y`) filtering. | Must |
| **FR-25** | The system shall deliver randomized question sequences and randomized answer-option ordering per attempt configuration. | Must |
| **FR-26** | The system shall support all five implemented question types: `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`, and `ESSAY`. | Must |
| **FR-27** | Instructors and Exam Officers shall inspect/preview examination questions and marks before officer approval and scheduling. | Must |
| **FR-28** | Exam Officers shall reschedule or cancel schedules with automated student notifications when operational adjustments are required. | Must |

### 5.5 Student examination experience

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-29** | Students shall view only their registered courses, eligible exam schedules, and personal academic profile. | Must |
| **FR-30** | The system shall clearly present examination instructions, schedule window, duration, venue, and marks before Passcode 1 entry begins the attempt. | Must |
| **FR-31** | The system shall enforce the scheduled start window (`scheduledStartAt` through `23:59:59` on the exam date) and attempt limits (`attemptLimit`). | Must |
| **FR-32** | The exam runner shall present distraction-free question navigation with question palette (answered, unanswered, flagged indicators) and MathText rendering. | Must |
| **FR-33** | The system shall autosave student selections and debounced text responses via REST API (`PUT /api/v1/exam-execution/attempts/{id}/answers`) with live sync status indicators. | Must |
| **FR-34** | The server shall maintain each candidate's individual `remainingActiveSeconds` timer via periodic heartbeats, automatically pausing on connection drop (`CONNECTION_PAUSED`) and auto-submitting upon active time expiration. | Must |
| **FR-35** | Students shall be able to review attempt progress and explicitly submit and lock an attempt prior to timer expiration, receiving a submission reference receipt. | Must |
| **FR-36** | Students shall be prevented from bypassing attempt limits, reusing Passcode 1 to resume paused attempts, or exceeding 5 failed passcode attempts within 5 minutes (rate-limit lockout). | Must |
| **FR-37** | Students shall not view correct answers, earned marks, or evaluation feedback until the Exam Officer officially approves and publishes the result (`PUBLISHED`). | Must |

### 5.6 Grading, results, and reporting

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-38** | Upon attempt submission, the system shall automatically grade objective question types (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`) accurately and idempotently. | Must |
| **FR-39** | Instructors shall evaluate pending subjective answers (`SHORT_ANSWER`, `ESSAY`), assign marks, and record feedback via the grading interface. | Must |
| **FR-40** | Exam Officers and Instructors shall view comprehensive course examination rosters uniting enrolled students, exam-eligible candidates, attempts, and grading/publication status. | Must |
| **FR-41** | Authorized Instructors, Exam Officers, and Administrators shall export examination rosters and scores to UTF-8 CSV files (`/api/v1/results/export`). | Must |
| **FR-42** | Within **My Courses**, Students shall view completed course exams, check officer approval status, and open a **See Detail** review page displaying all questions, choices, correct answers, and student selections once `PUBLISHED`. | Must |
| **FR-43** | Post-publication mark updates shall require authorized correction requests that record old/new marks, editor identity, timestamp, and reason in `ResultCorrectionAudit`. | Must |
| **FR-44** | Dashboards for Administrators, Exam Officers, and Instructors shall display live summary metrics, monitoring statuses, and participation counts. | Should |

### 5.7 Bulk data setup and administration

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| **FR-45** | System Administrators shall bulk-import student records via structured CSV upload (`/api/v1/students/import-csv`) with automated account creation. | Must |
| **FR-46** | The CSV import processor (`BulkImportResultDto`) shall validate fields row-by-row and return detailed counts (`totalRows`, `successCount`, `failureCount`) plus row-level error messages. | Must |
| **FR-47** | Re-running CSV imports or Flyway database migrations (`V1`–`V10`) shall safely validate existing unique keys without creating duplicate user or schema records. | Must |
| **FR-48** | Data imports shall reject conflicting/duplicate rows with diagnostic errors rather than silently overwriting existing accounts or grades. | Must |
| **FR-49** | The system shall support PostgreSQL database dump/restore procedures and versioned Flyway schema management. | Must |

### 5.8 Interface and localization
- The Next.js UI shall use Guzara College-approved institution name, logo, colors, and login screen text.
- Student sidebar navigation shall remain streamlined (`Dashboard`, `Academic Profile`, `My Courses`, `Available Exams`, `Exam Schedule`, `Notifications`), consolidating completed exam history, grades, and detailed answer-key reviews directly inside **My Courses**.
- System date/time display, scheduling windows, and calendar filtering shall use `Africa/Addis_Ababa` (or confirmed college timezone) consistently.
- The responsive Tailwind CSS v4 interface shall run cleanly on modern desktop and mobile browsers.

---

## 6. Non-functional requirements

Non-functional requirements describe the quality attributes and operating constraints of the platform. Targets below are proposed acceptance targets to be confirmed against Guzara College's expected concurrent load and server hardware.

| ID | Quality attribute | Requirement / proposed target |
| :--- | :--- | :--- |
| **NFR-01** | Performance | For a properly sized production environment, 95% of standard REST API and page requests should complete within 2–3 seconds under normal load, excluding client network latency and large CSV exports. |
| **NFR-02** | Concurrency | The backend (HikariCP + stateless JWT + Redis) and WebSocket broker shall be load-tested against Guzara College's peak concurrent examination sitting size prior to production sign-off. |
| **NFR-03** | Availability | Target monthly application availability: 99.5%, excluding planned maintenance windows and third-party power, ISP, or cloud hosting outages. |
| **NFR-04** | Security | Enforce HTTPS/TLS in production, `JWT_COOKIE_SECURE=true`, BCrypt password & passcode hashing, CORS origin whitelisting, and role-based `@PreAuthorize` controls. |
| **NFR-05** | Privacy | Restrict student personal details, live answers, and unpublished scores strictly by role; answer keys remain stripped from student API responses until `PUBLISHED`. |
| **NFR-06** | Reliability | Autosave, active timer pause/resume, auto-grading, and optimistic locking (`@Version` on attempts/results) shall be verified via integration tests before production use. |
| **NFR-07** | Usability | Common student tasks—login, locate exam, verify Passcode 1, answer with math rendering, submit, and inspect course results—shall require minimal training. |
| **NFR-08** | Compatibility | Support current stable versions of Google Chrome, Microsoft Edge, Mozilla Firefox, and Safari on desktop and mobile devices. |
| **NFR-09** | Maintainability | Modular Spring Boot domain packages, typed TypeScript/Next.js components, Flyway versioned migrations, API documentation, and runbooks shall be handed over. |
| **NFR-10** | Scalability | Stateless JWT backend architecture and Redis caching allow horizontal/vertical scaling as student enrollment and concurrent sittings expand. |
| **NFR-11** | Recoverability | Define institutional recovery targets; proposed baseline targets: RTO 8 hours and RPO 24 hours, subject to scheduled off-server PostgreSQL backups. |
| **NFR-12** | Localization | Server timezone (`ZoneId`) and client calendar keys (`toLocalDateKey`) shall maintain consistent local-date accuracy without UTC off-by-one shifts. |
| **NFR-13** | Auditability | Examination lifecycle transitions (`ExamEvent` log for start, heartbeat pause, resume, tab blur, passcode verification, submit) and post-publication result corrections (`ResultCorrectionAudit`) shall be permanently recorded. |
| **NFR-14** | Accessibility | Semantic HTML components, clear color-status badges, and keyboard-accessible controls across modals and exam navigation. |
| **NFR-15** | Portability | The full stack (PostgreSQL, Redis, Spring Boot JAR/container, Next.js build) shall be deployable cleanly via Docker Compose on Linux server infrastructure. |

### 6.1 Proposed service targets

| Measure | Proposed target | Notes |
| :--- | :--- | :--- |
| **Availability** | 99.5% monthly | Requires managed server, UPS/power, and stable network. |
| **Backup frequency** | Daily PostgreSQL dump + config snapshot | More frequent backups (e.g., before/after peak exam days) can be scheduled. |
| **Backup retention** | 30 days minimum | Final institutional archival policy to be confirmed by Guzara College. |
| **Restore test** | At least quarterly | Verified restore onto a staging PostgreSQL instance. |
| **Support response** | Within 1 business day for standard issues | Critical incident response during live exam windows subject to SLA. |
| **Critical issue workaround** | Target within 8 business hours | Resolution depends on root cause and server/network infrastructure access. |

---

## 7. Examination rules and workflows

### 7.1 Instructor and Exam Officer workflow
1. **Instructor** signs in, builds questions in the Question Bank (MCQ, True/False, Short Answer, Essay), creates an Examination draft, sets mark weights, and submits for approval (`SUBMITTED`).
2. **Exam Officer** reviews examination content, mark totals, and duration, then approves (`APPROVED`) or returns it (`REJECTED` with review feedback).
3. **Exam Officer** schedules the approved exam: assigns date, start time (`Africa/Addis_Ababa`), physical/online room, dry-run conflict checks, eligible candidate list, and 3 distinct 4-digit passcodes.
4. **Exam Officer** monitors live sitting progress via WebSocket telemetry (active, paused, submitted counts, heartbeat health, tab-blur flags).
5. Students submit or expire on schedule; the system auto-grades objective items immediately.
6. **Instructor** grades pending subjective questions (`SHORT_ANSWER`, `ESSAY`) and enters optional feedback.
7. **Exam Officer** reviews the complete exam roster (covering both course enrollments and exam-scheduled candidates) and publishes final results (`PUBLISHED`), optionally exporting CSV reports.

### 7.2 Student workflow
1. Student signs in with college-issued credentials and checks **Available Exams** or filters upcoming sittings on **Exam Schedule** (by Today, single day, or date range).
2. Student reads exam instructions, duration, venue, and rules, then clicks **Start Examination** and enters **Passcode 1** provided by the invigilator.
3. Server creates an `ExamAttempt`, initializes the candidate's individual `remainingActiveSeconds`, and delivers randomized questions with autosave and 12-second heartbeat sync.
4. If connection is interrupted, the server freezes active time (`CONNECTION_PAUSED`); upon reconnection, the student enters **Passcode 2** (first interruption) or **Passcode 3** (subsequent interruptions) to resume with preserved remaining time.
5. Student submits the attempt before deadline (or the server auto-submits upon active time expiration) and receives an official submission receipt (`ATT-#ID`).
6. Once the Exam Officer approves and publishes results, the student opens **My Courses → View Course Exams → See Detail** to inspect awarded marks, all options, correct answers, and their submitted answers.

### 7.3 Examination configuration baseline

| Setting | Demo baseline | Production decision |
| :--- | :--- | :--- |
| **Duration** | Set by Instructor per exam (default 60 minutes) | Confirm standard departmental exam durations. |
| **Question layout** | Full-screen distraction-free runner with question navigator palette | Confirm navigation policy (free question jumping vs. linear). |
| **Answer & question order** | Per-attempt randomized question & option sequence | Confirm randomization rules per assessment type. |
| **Attempts** | Configurable `attemptLimit` (default 1 attempt) | Set per examination and retake policy. |
| **Question types** | `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`, `ESSAY` | Confirm which courses permit manual-grading subjective items. |
| **Access passcodes** | Distinct 3-passcode sequence (Passcode 1 Start, Passcode 2/3 Resume) | Exam Officer sets per sitting and distributes via hall invigilators. |
| **Overrides & eligibility** | Auto-seeded from course enrollment + manual officer add/update | Require officer approval for late/special-case candidate additions. |
| **Correct answers** | Strictly hidden until Exam Officer status = `PUBLISHED` | Confirm whether post-publication answer-key review ("See Detail") should remain enabled per exam. |

### 7.4 Important examination integrity considerations
The platform enforces account ownership, RBAC isolation, 3-passcode hall gating, brute-force rate limiting (5 failures / 5-minute lock), server-controlled timers, heartbeat pause protection, tab-blur telemetry, and hidden answer keys until publication. However, browser-based software alone cannot prevent physical assistance or secondary devices outside the computer. For high-stakes testing, Guzara College should combine the platform's 3-passcode mechanism with physical hall invigilation, managed computer-lab networks, or Safe Exam Browser lockdown policies.

---

## 8. Data and information requirements

### 8.1 Main information entities

| Entity | Key information | Relationship / purpose |
| :--- | :--- | :--- |
| **Department & Program** | Department ID/code/name, Program ID/code/name, degree level | Academic unit structure owning courses, instructors, and students. |
| **Academic Year & Semester** | Year label, start/end dates, active flag, semester code/name | Organizes academic terms and active course offerings. |
| **User & Role** | User ID, email, full name, password hash, active flag, roles (`ADMIN`, `EXAM_OFFICER`, `INSTRUCTOR`, `STUDENT`) | Identity, authentication, and RBAC permission boundaries. |
| **Course & Course Offering** | Course code/name/credits, section, semester, assigned instructor | Academic subject and specific term teaching section. |
| **Enrollment** | Student, course offering, status (`ACTIVE`/`DROPPED`/`COMPLETED`), enrolled date | Determines regular course membership and student course portal visibility. |
| **Exam Room** | Room ID, code/name, building, seating capacity, active status | Physical or virtual venue reserved for scheduled examinations. |
| **Examination & Schedule** | Exam ID, title, marks, duration, approval status, schedule window (`scheduledStartAt` / `23:59:59`), timezone, 3 passcode hashes | Defines approved assessment rules and concrete scheduled sittings. |
| **Question & Bank** | Question ID, category, type (5 types), text, options (`isCorrect`, order), marks | Reusable instructor question repository linked via `ExamQuestion`. |
| **Attempt & Answer** | Attempt ID, student, schedule, status (`ACTIVE`, `CONNECTION_PAUSED`, `SUBMITTED`, etc.), `remainingActiveSeconds`, `resumeStage`, `StudentAnswer` | Tracks individual candidate sitting state, preserved time, events, and responses. |
| **Result & Audit** | `ExamResult` (earned/total marks, `gradingStatus`, `publicationStatus`), `GradeDetail`, `ResultCorrectionAudit` | Stores graded outcomes, question breakdown, publication metadata, and immutable mark-change history. |

### 8.2 Data handling rules
- Enforce unique institutional identifiers (email, course code, student registration number, room code) at both database and service layers.
- Restrict student result queries strictly to the owning student (`userId`) and withhold marks/answer keys whenever `publicationStatus != PUBLISHED`.
- Do not populate production databases with sample test users or mock attempts.
- Restrict exported CSV result files containing student identities and scores to authorized staff.
- Maintain automated PostgreSQL backups before Flyway schema migrations, bulk CSV imports, or high-stakes examination cycles.

---

## 9. Technical architecture and technology stack

The platform follows a clean, layered monolithic backend paired with a modern React/Next.js frontend, giving Guzara College full ownership of the codebase without third-party PHP plugin lock-in.

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Application** | Next.js 16.4.3 (React 19.3, TypeScript 5, Tailwind CSS v4, Turbopack) | Role-specific responsive portals, KaTeX math rendering, interactive calendar, and STOMP WebSocket monitoring UI. |
| **Backend API & Engine** | Spring Boot 4.1.2 (Java 25, Spring Security 7, JPA/Hibernate, Flyway) | Stateless JWT REST API (`/api/v1/*`), 3-passcode enforcement, exam timer/heartbeat scheduler, auto/manual grading engine, and CSV export. |
| **Real-Time Messaging** | Spring WebSocket (STOMP) + `@stomp/stompjs` | Live Exam Officer monitoring updates and real-time in-app candidate notifications. |
| **Database** | PostgreSQL 17 / 18 with Flyway (`V1`–`V10`) | ACID-compliant persistent storage for academic structure, exams, timed attempts, grades, and audit logs. |
| **Cache / Broker** | Redis 7 (`redis:7-alpine` in Docker Compose) | Containerized cache and future session/STOMP broker scaling layer. |
| **Containerization & Proxy** | Docker Compose + Nginx reverse proxy | Coordinates database, cache, backend, frontend, HTTPS/SSL termination, and port isolation. |

### 9.1 Logical architecture
```text
Students  |  Instructors  |  Exam Officers  |  System Administrators
                         ↓
       Web Browser over HTTPS (REST + STOMP WebSockets)
                         ↓
       Nginx Reverse Proxy & SSL Termination
           ┌─────────────┴─────────────┐
           ▼                           ▼
   Next.js 16 Frontend        Spring Boot 4.1 API (Java 25)
  (Port 3000 - React UI)     (Port 8080 - JWT, Timers, Grading)
                                       │
                        ┌──────────────┴──────────────┐
                        ▼                             ▼
             PostgreSQL Database (RDBMS)        Redis 7 Cache
        (Docker Compose deployment on college-approved infrastructure)
```

### 9.2 Deployment topology
For production, the recommended setup is a Linux server or managed VPS/cloud host running Nginx with SSL/TLS certificates forwarding requests to the Next.js frontend and Spring Boot API, backed by persistent PostgreSQL and Redis volumes on a private Docker network (no public exposure of ports 5432 or 6379). For large concurrent exam cohorts, the stateless Spring Boot API and PostgreSQL connection pool (HikariCP) can be scaled vertically or behind a load balancer.

### 9.3 Version and maintenance policy
Before go-live, the deployment team shall pin exact production Docker image tags (OpenJDK 25 / Node 20+ / `postgres:17-alpine` / `redis:7-alpine` / Nginx), configure externalized environment secrets (`.env`), validate Flyway migration checksums (`spring.flyway.validate-on-migrate=true`), and document routine OS/security patching and rollback procedures.

---

## 10. Security, privacy and integrity controls

### 10.1 Required controls
- Enforce HTTPS/TLS for all production web traffic, REST API calls, WebSocket (`wss://`) connections, and cookies (`JWT_COOKIE_SECURE=true`).
- Hash all user passwords and 4-digit examination passcodes using BCrypt (`PasswordEncoder`); never store plaintext secrets in PostgreSQL or source files.
- Replace all default development `JWT_SECRET`, database passwords, and demo accounts (`*@college.edu`) prior to go-live.
- Enforce method-level role checks (`@PreAuthorize`) and object-level ownership validation (e.g., instructors own their courses; students access only their own attempts and published results).
- Restrict PostgreSQL (5432), Redis (6379), and container management sockets to internal/localhost networks behind host firewalls.
- Protect `.env` files, backup archives, and CSV grade exports with strict filesystem permissions; never commit secrets to Git.
- Enforce strict CORS origin policies (`app.cors.allowed-origins` locked strictly to Guzara College's production domain).
- Maintain immutable event trails (`ExamEvent`, `AttemptPasscodeAttempt`, `ResultCorrectionAudit`) and execute security/vulnerability checks before acceptance.

### 10.2 Exam-specific integrity
- Strip `isCorrect` flags and evaluation feedback from API payloads until `ExamResult.publicationStatus == PUBLISHED`.
- Prevent unauthorized modification or deletion of active/submitted attempts and lock answers permanently once `SUBMITTED`, `AUTO_SUBMITTED`, or `EXPIRED`.
- Enforce rate-limiting on passcode verification (`MAX_FAILED_ATTEMPTS = 5` in 5 minutes triggers automatic temporary lockout).
- Preserve exact `remainingActiveSeconds` across disconnects, browser refreshes, and tab closures; require invigilator Passcode 2/3 authorization before resuming.
- Log client `TAB_BLUR` focus-loss events to the Exam Officer monitoring dashboard in real time.

### 10.3 Privacy and institutional governance
Guzara College shall define the data controller, authorized result publishers, retention period for attempt logs and grade records, and institutional user privacy notices. The college must supply and authorize use of its official emblem, naming, and real student/staff datasets. This SRS/Proposal is a technical and commercial baseline and does not constitute formal legal certification.

---

## 11. Deployment, operations and backup

### 11.1 Deployment activities
1. Confirm server OS, CPU, RAM, storage, backup destination, domain name, DNS, and campus bandwidth capacity.
2. Provision production Linux host, Docker/Docker Compose, and Nginx SSL/TLS certificates.
3. Configure environment variables (`DB_HOST`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_COOKIE_SECURE=true`, `CORS_ALLOWED_ORIGINS`, `NEXT_PUBLIC_API_URL`, timezone).
4. Deploy PostgreSQL and Redis containers with persistent volumes and run Flyway database migrations (`V1`–`V10`).
5. Apply Guzara College branding, create initial Administrator and Exam Officer accounts, and load approved departments, programs, courses, instructors, and students (via CSV/API).
6. Execute end-to-end smoke tests (login, exam approval, 3-passcode execution, WebSocket monitoring, grading, result publication, CSV export).
7. Execute backup/restore verification and agreed concurrent load tests.
8. Conduct staff training and complete technical/operational handover.

### 11.2 Backup requirements

| Backup item | Recommended treatment |
| :--- | :--- |
| **PostgreSQL database (`oes_db`)** | Daily automated `pg_dump` (custom/compressed encrypted archive) stored off-server or in dedicated backup storage. |
| **Application builds & Flyway state** | Maintain tagged Git releases, pinned container images, and migration history alongside DB backups. |
| **Configuration and secrets** | Store encrypted production `.env` backups securely outside source control with restricted admin access. |
| **Retention** | Minimum 30 daily restore points proposed; longer retention around semester/graduation periods as approved by Guzara College. |
| **Restore testing** | Perform verified restore onto a non-production staging instance before launch and at least quarterly thereafter. |
| **Responsibility** | Assign clear monitoring ownership between Guzara College IT and the support provider to verify daily backup completion. |

### 11.3 Operations responsibilities
Guzara College should designate an IT coordinator responsible for host availability, SSL/domain maintenance, account governance approvals, backup audit review, and incident escalation. Ongoing post-warranty technical operations, security patching, and live exam-window standby support can be contracted separately under a recurring support SLA.

---

## 12. Testing and acceptance criteria

| Test area | Example acceptance condition |
| :--- | :--- |
| **Authentication & JWT** | Valid users log in via JWT access/refresh tokens; invalid credentials fail; deactivated accounts are blocked; token refresh/logout works seamlessly. |
| **Role access (RBAC)** | Each of the 4 roles (`ADMIN`, `EXAM_OFFICER`, `INSTRUCTOR`, `STUDENT`) accesses only its authorized endpoints and UI views; cross-role access returns HTTP 403. |
| **Academic structure** | Departments, programs, academic years, semesters, courses, offerings, and rooms link cleanly with validated uniqueness. |
| **Enrollment & Eligibility** | Students see only enrolled courses; officer eligibility additions automatically sync offering enrollments; unauthorized enrollment changes are rejected. |
| **Exam Approval & Scheduling** | Draft exams cannot be scheduled until Officer approves; conflict checker flags room/student overlaps; interactive calendar filters Today, single day, and date ranges accurately. |
| **3-Passcode & Rate Limiting** | Passcode 1 starts exam; Passcode 1 is rejected on resume; Passcode 2/3 resumes paused attempts; 5 invalid attempts trigger 5-minute rate-limit lock. |
| **Timer, Pause & Autosave** | Candidate answers autosave reliably; simulated disconnect pauses server `remainingActiveSeconds`; time expiry triggers server `AUTO_SUBMITTED`. |
| **Question types & Grading** | All 5 question types display (with MathText) and save; objective questions auto-grade accurately; manual grading & audit-trailed corrections calculate exact totals. |
| **Officer Roster & Export** | Roster displays both course-enrolled and schedule-eligible students; CSV export (`/api/v1/results/export`) produces accurate spreadsheet output. |
| **Answer Confidentiality & Detail Review** | Correct answers and marks stay hidden while `DRAFT`; once `PUBLISHED`, student **My Courses → See Detail** displays questions, choices, correct answers, and student selections. |
| **Bulk CSV Import** | Valid student rows import cleanly with `BulkImportResultDto` counts; duplicate/invalid rows report row-level errors without corrupting existing accounts. |
| **Backup and Restore** | PostgreSQL backup dump restores cleanly into a test instance with full integrity verified. |
| **WebSocket Monitoring & Concurrency** | Live monitoring dashboard tracks active/paused/submitted statuses under agreed concurrent sitting load within response targets. |
| **Browser compatibility** | Core instructor, officer, and student exam workflows pass on agreed desktop and mobile browsers. |

### 12.1 User acceptance testing (UAT)
Guzara College representatives will execute agreed UAT scenarios across Administrator, Exam Officer, Instructor, and Student workflows using staging accounts and sample academic data. Defects will be logged by severity and reproduction steps. Any critical defects affecting authentication, RBAC isolation, timer accuracy, autosave, grading correctness, or publication privacy must be resolved before production go-live.

### 12.2 Acceptance and sign-off
The system is accepted upon passing all **Must** functional and security criteria, closing critical UAT defects, delivering agreed deployment/training artifacts, and receiving written sign-off from Guzara College's authorized representative.

---

## 13. Implementation plan and deliverables

| Phase | Activities | Estimated duration | Deliverables |
| :--- | :--- | :--- | :--- |
| **1. Discovery and confirmation** | Stakeholder workshop, 4-role workflow validation, server sizing review, policy and acceptance criteria sign-off. | 1 week | Approved SRS scope, timezone/timer rules, and hosting specification. |
| **2. Branding & configuration customization** | Guzara College branding in Next.js UI, domain/CORS config, academic hierarchy setup, and validation of passcode/grading settings. | 2 weeks | Rebranded staging environment (Next.js + Spring Boot) and verified configuration. |
| **3. Data setup and migration** | Prepare and validate Guzara departments, programs, courses, rooms, and student/staff CSV imports; verify enrollments and initial exam datasets. | 1 week | Populated academic catalog, CSV import report, and validation checklist. |
| **4. Production deployment and hardening** | Configure Docker Compose, Nginx HTTPS/SSL, JWT/DB secrets, firewall policies, WebSocket proxying, and daily PostgreSQL backup jobs. | 1 week | Hardened production environment, deployment runbook, and backup schedule. |
| **5. Testing and UAT** | Execute integration/API verification, RBAC audit, 3-passcode/disconnect resilience tests, restore test, load test, and client UAT. | 1 week | Test summary report, defect closure log, and signed UAT acceptance. |
| **6. Training and handover** | Hands-on training for Administrators, Exam Officers, and Instructors; deliver user guides, operational runbook, and production credentials handover. | 1 week | Training completion, user manuals, technical handover, and final sign-off. |

Indicative delivery duration: approximately **7 weeks** from contract signature, receipt of Guzara College branding/academic inputs, and availability of hosting infrastructure. Timelines may adjust if external integrations, major custom feature requests, or hardware procurement are added.

### 13.1 Proposed deliverables
- Customized, production-deployed Guzara College Online Examination System (Next.js frontend, Spring Boot API, PostgreSQL + Redis).
- Full source code repositories (`onlineexamsystem` & `oes-frontend`), Docker Compose deployment files, and Flyway migration scripts.
- Student CSV bulk import template and data setup documentation.
- Role-specific user guides (Administrator, Exam Officer, Instructor, Student quick-start).
- Infrastructure deployment, SSL, backup, and PostgreSQL restoration runbook.
- Functional, security, and UAT acceptance report.
- Training sessions for nominated college staff and warranty support escalation matrix.

---

## 14. Cost estimation and budget

The following is an indicative professional-services estimate for adapting the existing College OES platform (`onlineexamsystem` + `oes-frontend`) for Guzara College, validating all workflows, deploying to a production environment, and delivering training and handover. Amounts are planning estimates, not a binding quotation.

### 14.1 One-time implementation budget

| No. | Cost item | Included work | Estimate (ETB) |
| :--- | :--- | :--- | :--- |
| **1** | Requirements confirmation and project planning | Discovery workshop, role matrix confirmation (Admin/Officer/Instructor/Student), and UAT criteria | 15,000 |
| **2** | Guzara branding and frontend customization | Institution logo, colors, login UI, college headers, and tailored student portal navigation | 10,000 |
| **3** | Academic structure and user-role configuration | Departments, programs, years, semesters, course offerings, rooms, and RBAC boundary verification | 25,000 |
| **4** | Examination & grading workflow setup | 3-passcode security, active timer/heartbeat rules, 5 question types, manual grading, and result publication checks | 20,000 |
| **5** | Data import and initial setup | CSV student import template execution, initial course/user loading, and data integrity validation | 25,000 |
| **6** | Production deployment and security hardening | Docker Compose, Nginx HTTPS/SSL setup, `JWT_SECRET` & DB hardening, firewall rules, and automated backups | 30,000 |
| **7** | Testing and quality assurance | End-to-end API/UI tests, disconnect-resume testing, restore testing, and concurrent load verification | 25,000 |
| **8** | Documentation and training | Role-based manuals, technical handover, and staff training workshops | 10,000 |
| **9** | Project management and coordination | Sprint tracking, stakeholder status reviews, issue resolution, and delivery management | 20,000 |
| **10** | Contingency allowance | Allowance for minor configuration adjustments during deployment (major scope changes excluded) | 20,000 |
| **Budget summary** | | | **Amount (ETB)** |
| **Subtotal / indicative project price** | | | **200,000** |
| **Indicative total before applicable taxes** | | | **200,000 ETB** |

### 14.2 Optional recurring and third-party costs

| Item | Indicative budget guidance | Pricing treatment |
| :--- | :--- | :--- |
| **Server / cloud hosting** | Quote based on concurrent exam capacity, PostgreSQL/Redis RAM/CPU, and uptime target. | Excluded; paid directly by college or quoted separately. |
| **Domain name and SSL** | Annual domain registration fee; SSL certificates (Let's Encrypt automated or commercial SSL). | Excluded; domain/provider dependent. |
| **Internet and campus network** | Depends on ISP bandwidth, campus Wi-Fi/LAN density, and redundancy requirements. | Excluded; college operational expense. |
| **Server hardware, UPS and storage** | Applicable if hosted on-premises at Guzara College data center/lab. | Excluded; requires campus infrastructure assessment. |
| **Ongoing technical support** | Suggested SLA plan: **15,000 ETB/month** for monitoring, backup verification, OS/security updates, and live exam support up to an agreed monthly hours cap. | Optional recurring service; contracted separately. |
| **Major enhancements / integrations** | SMTP email/SMS gateway, SIS/registrar API integration, webcam/biometric proctoring, Safe Exam Browser integration, or custom question types. | Handled via formal change request and separate estimate. |

### 14.3 Suggested payment schedule

| Milestone | Percentage | Amount (ETB) | Payment trigger |
| :--- | :--- | :--- | :--- |
| **Contract signing and project kickoff** | 40% | 80,000 | Signed agreement and project kickoff. |
| **Completion of configuration and staging environment** | 30% | 60,000 | Client review of branded staging system with loaded sample structure. |
| **Production deployment and UAT completion** | 20% | 40,000 | UAT signed off and production candidate deployed cleanly. |
| **Final handover and training** | 10% | 20,000 | User guides, runbooks, source handover, and staff training completed. |

### 14.4 Budget basis and exclusions
- Assumes the existing `onlineexamsystem` (Spring Boot) and `oes-frontend` (Next.js) repositories form the agreed base platform.
- Assumes no major architectural rewrites or custom LMS content-authoring modules (video lectures, SCORM, discussion forums) beyond the core examination platform.
- Assumes one Guzara College deployment, one approved branding theme, and one initial institutional data onboarding cycle.
- Excludes physical servers, VPS/cloud hosting, internet connectivity, domains, paid third-party APIs (SMS/email), and applicable local taxes.
- Excludes manual digitization of large legacy paper question banks or extensive historical transcript cleanup.
- Excludes native mobile apps, webcam/AI video proctoring, and fully offline exam execution.
- Changes in peak concurrency targets, uptime SLAs, or integrations may affect pricing and schedule.

### 14.5 Commercial options

| Option | Indicative price | Description |
| :--- | :--- | :--- |
| **Configured demo / pilot** | **ETB 100,000** | Guzara branding, initial roles, limited pilot academic catalog, and demonstration staging deployment. Not intended for full campus high-stakes production use. |
| **Recommended college deployment** | **ETB 200,000** | Full scope and deliverables in this proposal, including production deployment, Nginx/SSL hardening, testing, training, and technical handover (hosting/hardware excluded). |
| **Extended institutional deployment** | **From ETB 300,000** | Scoped after discovery; may include large-scale cluster load testing, external SMTP/SMS OTP integration, automated SIS sync, or Safe Exam Browser enforcement. |

The recommended option is the **ETB 200,000** college deployment scope. A final binding commercial offer will be issued after technical review, concurrent capacity confirmation, and feature sign-off.

---

## 15. Assumptions, risks and dependencies

| Risk / dependency | Potential impact | Mitigation / owner |
| :--- | :--- | :--- |
| **Unconfirmed concurrent exam load** | CPU, database connection pool, or network bottlenecks during simultaneous lab/campus exams. | College confirms peak concurrent test-takers; provider tunes HikariCP, Redis, JVM heap, and runs load tests. |
| **Campus power or internet drops** | Candidate browsers disconnect mid-examination. | Platform auto-pauses active timer via server heartbeat and preserves remaining time via Passcode 2/3 resume; college maintains UPS/network backup. |
| **Delayed branding or catalog data** | Delays Phase 2/3 onboarding and UAT dates. | College supplies logo, department/course lists, and student CSV files according to agreed schedule. |
| **Improper passcode handling** | Unauthorized students accessing an exam if passcodes leak early. | Enforce distinct 4-digit Passcode 1, 2, 3 per sitting; invigilators announce Passcode 1 inside the hall and issue Passcode 2/3 strictly upon verified interruptions. |
| **Default secrets left unchanged** | Security exposure if demo credentials or default JWT/DB passwords remain live. | Production hardening checklist mandates rotating `JWT_SECRET`, PostgreSQL credentials, and removing demo users prior to launch. |
| **No external email/SMS gateway** | Users cannot self-reset forgotten passwords via email links. | Administrators manage password resets internally, or college contracts an optional SMTP/SMS gateway integration. |
| **Scope expansion** | Schedule or cost overruns from late feature requests. | Enforce formal written change-request sign-off for new features or integrations. |

### 15.1 Client responsibilities
- Appoint an authorized project coordinator and academic/IT decision-makers.
- Provide approved Guzara College logo, official naming, color preferences, and institutional policy rules.
- Supply validated department, program, semester, course, instructor, and student CSV datasets.
- Provide or procure suitable Linux hosting/VPS resources, domain name, internet connectivity, and lab power reliability.
- Execute timely UAT reviews and sign-off milestones.
- Nominate staff (Admins, Exam Officers, Instructors) to attend handover and training sessions.

---

## 16. Warranty, maintenance and support

### 16.1 Warranty proposal
A **60-day defect-correction warranty** is proposed from final acceptance for reproducible software defects within the delivered Spring Boot / Next.js scope. The warranty excludes new feature additions, unauthorized code/database alterations, hardware failures, ISP/power outages, or issues caused by unmanaged external infrastructure changes.

### 16.2 Optional support plan
An optional post-warranty support retainer is available at an indicative **15,000 ETB/month** (with agreed monthly hours cap and response SLA), covering routine system monitoring, backup/restore verification, security patch updates, and technical support during examination periods. Server hosting, hardware, and major new feature development are excluded unless separately contracted.

| Severity | Example | Proposed response target |
| :--- | :--- | :--- |
| **Critical** | Platform inaccessible during a live scheduled examination; suspected data corruption or major security incident. | Acknowledge within **2 business hours** during contracted support hours. |
| **High** | Core workflow (e.g., exam start, autosave, grading, or publication) blocked for a group of users with no workaround. | Acknowledge within **1 business day**. |
| **Medium** | Non-critical feature defect or UI issue where a practical workaround exists. | Acknowledge within **2 business days**. |
| **Low** | Minor visual adjustment, reporting question, or enhancement request. | Acknowledge within **3 business days**. |

---

## 17. Approval and sign-off

By signing below, the parties confirm that they have reviewed the proposed scope, system architecture, assumptions, indicative budget, and responsibilities. A separate service agreement or purchase order will govern binding commercial terms, taxes, delivery dates, data ownership, and SLA terms.

| For Guzara College | For the service provider / project team |
| :--- | :--- |
| Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Title: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Title: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Official stamp: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Official stamp: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |

---

## Appendix A — Demo baseline supplied for this proposal

| Item | Current system baseline (`d:\OES`) |
| :--- | :--- |
| **Departments** | 16 seeded academic departments |
| **Programs** | 3 degree programs |
| **Academic years & Semesters** | 2 academic years / 2 semesters |
| **Users & Roles** | 58 accounts across `ADMIN`, `EXAM_OFFICER`, `INSTRUCTOR` (15), and `STUDENT` (41) |
| **Courses & Course Offerings** | 3 sample courses / 2 active course offerings (`CS101`, `CS301`) |
| **Exam Rooms** | 3 configured examination rooms / venues |
| **Examinations & Questions** | 22 sample examinations and 14 categorized questions (5 supported question types) |
| **Core exam behavior** | Server-authoritative individual duration timer, 12s WebSocket/REST heartbeat pause protection, randomized items/options, 3-passcode gating (`1234` / `5678` / `9012` demo codes) |
| **Technology stack** | Next.js 16.4.3 (React 19), Spring Boot 4.1.2 (Java 25), PostgreSQL 17/18, Redis 7, Flyway, STOMP WebSockets, Docker Compose |
| **Default timezone & Locale** | `Africa/Addis_Ababa` (EAT, UTC+3) |

---

## Appendix B — Items requiring confirmation at discovery

1. How many active student, instructor, and exam officer accounts will Guzara College onboard in Year 1?
2. What is the maximum number of students expected to sit an examination concurrently?
3. Will the platform be hosted on Guzara College on-premises servers or a cloud/VPS provider?
4. What is Guzara College's exact academic calendar structure (semesters/terms), grading scale, and departmental hierarchy?
5. Should the college retain `Africa/Addis_Ababa` as the system operating time zone?
6. For `SHORT_ANSWER` and `ESSAY` questions, does the college prefer manual instructor evaluation only, or keyword hints/rubric templates?
7. Confirm whether students should always wait for **Exam Officer publication (`PUBLISHED`)** before seeing marks and opening the **My Courses → See Detail** answer-key review.
8. Confirm the preferred invigilator workflow for issuing Passcode 1, Passcode 2, and Passcode 3 during network/power interruptions and any desired heartbeat pause timeout threshold.
9. Are optional future extensions (SMTP email, SMS notifications, Safe Exam Browser enforcement, or registrar SIS integration) needed in Phase 1 or Phase 2?
10. What data archival retention duration and backup RTO/RPO targets must be written into institutional policy?

---

## Appendix C — Glossary

| Term | Meaning |
| :--- | :--- |
| **College OES** | Custom digital examination platform built on Next.js (frontend) and Spring Boot (backend). |
| **Exam Officer** | Governance role responsible for reviewing/approving exams, scheduling sittings, managing rooms & student eligibility, live monitoring, and publishing results. |
| **3-Passcode Sequence** | Security control using distinct 4-digit codes: Passcode 1 (Initial Start), Passcode 2 (First Resume), and Passcode 3 (Subsequent Resumes). |
| **Question Bank** | Categorized reusable repository of questions supporting 5 types (`SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`, `ESSAY`) and LaTeX math. |
| **Exam Attempt & Heartbeat** | An individual candidate sitting tracked by server timestamps and periodic heartbeats that freeze active time if connectivity drops (`CONNECTION_PAUSED`). |
| **Eligibility Roster** | List of cleared students attached to an `ExamSchedule`, automatically kept synchronized with course offering enrollments. |
| **Result Publication & Audit** | Exam Officer approval step converting `DRAFT` graded scores into `PUBLISHED` student results, with post-publication edits tracked in `ResultCorrectionAudit`. |
| **UAT** | User Acceptance Testing executed by nominated Guzara College staff before production launch. |
| **RTO / RPO** | Recovery Time Objective (max acceptable downtime) and Recovery Point Objective (max acceptable data-loss window) for disaster recovery. |
