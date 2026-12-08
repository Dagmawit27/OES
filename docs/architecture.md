# Architecture Documentation — College Online Examination System (OES)

## System Overview
The College Online Examination System is built as a full-stack, modular monolithic web application tailored for higher education institutions.

```
       [ Client: Next.js 16 + React 19 + Tailwind v4 ]
                           |
                     (REST / HTTP)
                           v
        [ Nginx Reverse Proxy / SSL Termination ]
                           |
                           v
 [ Spring Boot 4.1.2 Backend (Java 25) - Layered Architecture ]
      ├── Controller Layer (REST /api/v1/*)
      ├── Security Layer (Spring Security + JWT + BCrypt)
      ├── Service Layer (Business rules, Exam timers, Grading)
      └── Repository Layer (Spring Data JPA / Hibernate)
              |                     |
              v                     v
   [ PostgreSQL 18 (RDBMS) ]   [ Redis 7 (Cache / WS Broker) ]
```

## Frontend Architecture (`oes-frontend`)
- **Framework:** Next.js 16.4.3 (App Router with Turbopack, Cache Components, and Partial Prefetching)
- **UI & Styling:** Tailwind CSS v4, Lucide React icons, shadcn/ui components (`Button`, `Input`, `Card`, `Badge`, `Alert`)
- **State Management & Authentication:**
  - `AuthContext`: Centralized React Context managing session lifecycle, user profile, role permissions (`hasRole`, `hasAnyRole`), and login/logout.
  - `apiClient`: Axios client configured with `withCredentials: true` (HttpOnly cookies) and automatic request/response interceptors for seamless token refresh upon HTTP 401.
- **Layout Architecture:**
  - `Sidebar`: Dark navy (`bg-slate-900`) sticky sidebar displaying role-filtered navigation items tailored for Administrator, Exam Officer, Instructor, and Student.
  - `Topbar`: Light header (`bg-white`) displaying real-time system connection indicator, formatted role badge, user profile chip, and logout action.
  - `DashboardShell`: Unified responsive container combining sidebar, topbar, and role-guarded route protection.
  - `ProtectedRoute`: Client-side route guard enforcing authentication and role-based permissions before page rendering.

## Backend Layered Modular Architecture (`onlineexamsystem`)
Packages are organized by business domain with clear separation of concerns:
- `com.oes.onlineexamsystem.config` — Security, CORS, Flyway, and infrastructure beans.
- `com.oes.onlineexamsystem.common` — Shared DTOs (`ApiResponse`, `ErrorResponse`, `PagedResponse`), custom exceptions, and `GlobalExceptionHandler`.
- `com.oes.onlineexamsystem.auth` — Authentication, JWT token management (HMAC-SHA256, 15m access / 7d refresh), refresh token revocation, and user security principal.
- `com.oes.onlineexamsystem.user` — User accounts and role management with Spring Data JPA Specification filtering.
- `com.oes.onlineexamsystem.academic` — Departments, programs, academic years, semesters, courses, and enrollments (Milestone 5).
- `com.oes.onlineexamsystem.question` — Question bank supporting 5 question types with options (Milestone 6).
- `com.oes.onlineexamsystem.examination` — Examination creation, question association, and approval workflow (Milestone 7).
- `com.oes.onlineexamsystem.schedule` — Examination scheduling and student eligibility enforcement (Milestone 8).
- `com.oes.onlineexamsystem.attempt` — Server-timed student exam sessions with autosave (Milestone 9).
- `com.oes.onlineexamsystem.grading` — Automated and manual grading, grade calculation, and results publication (Milestone 10).
- `com.oes.onlineexamsystem.notification` — Real-time WebSocket monitoring and announcements (Milestone 11).

## Error Handling & API Standards
- Standardized response wrapper: `ApiResponse<T>` (`success`, `message`, `data`, `timestamp`).
- Standardized error response: `ErrorResponse` (`success: false`, `status`, `error`, `message`, `path`, `timestamp`, `fieldErrors`).
- Centralized exception interception via `@RestControllerAdvice` handling Bean Validation, constraint violations, and business logic exceptions.
