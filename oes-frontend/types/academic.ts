export interface Department {
  id: number;
  programId: number;
  programName?: string;
  programCode?: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Program {
  id: number;
  name: string;
  code: string;
  degreeType: string;
  durationYears: number;
  isActive: boolean;
}

export interface AcademicYear {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isActive?: boolean;
}

export interface Semester {
  id: number;
  academicYearId: number;
  academicYearName?: string;
  name: string;
  semesterNumber: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isActive?: boolean;
}

export interface Course {
  id: number;
  departmentId: number;
  departmentName?: string;
  programId?: number;
  programName?: string;
  programCode?: string;
  name: string;
  code: string;
  description?: string;
  credits: number;
  yearLevel?: number;
  isActive: boolean;
}

export interface CourseOffering {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  semesterId: number;
  semesterName: string;
  academicYearId?: number;
  academicYearName?: string;
  programId?: number | null;
  programName?: string | null;
  programCode?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  studentYearLevel?: number | null;
  instructorId: number;
  instructorName: string;
  instructorEmployeeId: string;
  section: string;
  maxStudents: number;
  enrolledStudentsCount: number;
  isActive: boolean;
}

export interface Student {
  id: number;
  userId: number;
  userEmail: string;
  userFullName: string;
  programId: number;
  programName?: string;
  programCode?: string;
  departmentId?: number | null;
  departmentName?: string | null;
  departmentCode?: string | null;
  academicYearId?: number | null;
  academicYearName?: string | null;
  admissionAcademicYearId?: number | null;
  admissionAcademicYearName?: string | null;
  registrationNumber: string;
  yearOfStudy: number;
  section?: string;
  isActive?: boolean;
}

export interface Instructor {
  id: number;
  userId: number;
  userEmail: string;
  userFullName: string;
  departmentId: number;
  departmentName?: string;
  programId?: number | null;
  programName?: string | null;
  programCode?: string | null;
  employeeId: string;
  specialization?: string;
  isActive?: boolean;
}

export interface Enrollment {
  id: number;
  studentId: number;
  studentName: string;
  studentRegistrationNumber: string;
  studentEmail: string;
  studentYearOfStudy?: number;
  studentProgramId?: number;
  studentProgramCode?: string;
  studentDepartmentId?: number | null;
  studentDepartmentName?: string | null;
  studentAcademicYearId?: number | null;
  studentAcademicYearName?: string | null;
  studentSection?: string;
  studentIsActive?: boolean;
  courseOfferingId: number;
  courseName: string;
  courseCode: string;
  semesterName: string;
  instructorName: string;
  section: string;
  enrolledDate: string;
  status: 'ACTIVE' | 'DROPPED' | 'COMPLETED';
  enrollmentSource?: 'AUTOMATIC_REVIEW' | 'MANUAL' | 'BULK_CSV';
  createdByName?: string | null;
  reason?: string | null;
  allowCrossDepartment?: boolean;
}

export interface EligibleStudent {
  studentId: number;
  registrationNumber: string;
  fullName: string;
  email: string;
  programId?: number | null;
  programCode?: string | null;
  programName?: string | null;
  departmentId?: number | null;
  departmentCode?: string | null;
  departmentName?: string | null;
  academicYearId?: number | null;
  academicYearName?: string | null;
  yearOfStudy: number;
  section?: string;
  isActive: boolean;
  alreadyEnrolled: boolean;
  previousStatus?: string | null;
  matchesProgram: boolean;
  matchesDepartment: boolean;
  matchesAcademicYear: boolean;
  matchesYearLevel: boolean;
  matchesSection: boolean;
  recommendedSelected: boolean;
}

export interface BulkEnrollmentRequest {
  courseOfferingId: number;
  studentIds: number[];
  enrollmentSource?: 'AUTOMATIC_REVIEW' | 'MANUAL' | 'BULK_CSV';
  reason?: string;
  allowCrossDepartment?: boolean;
}

export interface BulkEnrollmentResult {
  totalRequested: number;
  enrolledCount: number;
  skippedCount: number;
  failedCount: number;
  enrolledStudentIds: number[];
  messages: string[];
}

export interface ImportErrorDetail {
  rowNumber: number;
  identifier: string;
  message: string;
}

export interface BulkImportResult {
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  errors: ImportErrorDetail[];
}
