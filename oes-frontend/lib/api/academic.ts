import { apiClient } from "./client";
import { ApiResponse } from "@/types/auth";
import {
  Department,
  Program,
  AcademicYear,
  Semester,
  Course,
  CourseOffering,
  Enrollment,
  Student,
  Instructor,
  BulkImportResult,
  EligibleStudent,
  BulkEnrollmentRequest,
  BulkEnrollmentResult,
} from "@/types/academic";

export const academicApi = {
  // Departments
  async getDepartments(programId?: number): Promise<ApiResponse<Department[]>> {
    const response = await apiClient.get<ApiResponse<Department[]>>("/departments", {
      params: programId !== undefined ? { programId } : undefined,
    });
    return response.data;
  },

  async getDepartmentById(id: number): Promise<ApiResponse<Department>> {
    const response = await apiClient.get<ApiResponse<Department>>(`/departments/${id}`);
    return response.data;
  },

  async createDepartment(data: Partial<Department>): Promise<ApiResponse<Department>> {
    const response = await apiClient.post<ApiResponse<Department>>("/departments", data);
    return response.data;
  },

  async updateDepartment(id: number, data: Partial<Department>): Promise<ApiResponse<Department>> {
    const response = await apiClient.put<ApiResponse<Department>>(`/departments/${id}`, data);
    return response.data;
  },

  async deleteDepartment(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/departments/${id}`);
    return response.data;
  },

  // Programs
  async getPrograms(): Promise<ApiResponse<Program[]>> {
    const response = await apiClient.get<ApiResponse<Program[]>>("/programs");
    return response.data;
  },

  async createProgram(data: Partial<Program>): Promise<ApiResponse<Program>> {
    const response = await apiClient.post<ApiResponse<Program>>("/programs", data);
    return response.data;
  },

  async updateProgram(id: number, data: Partial<Program>): Promise<ApiResponse<Program>> {
    const response = await apiClient.put<ApiResponse<Program>>(`/programs/${id}`, data);
    return response.data;
  },

  async deleteProgram(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/programs/${id}`);
    return response.data;
  },

  // Academic Years & Semesters
  async getAcademicYears(): Promise<ApiResponse<AcademicYear[]>> {
    const response = await apiClient.get<ApiResponse<AcademicYear[]>>("/academic-years");
    return response.data;
  },

  async createAcademicYear(data: Partial<AcademicYear>): Promise<ApiResponse<AcademicYear>> {
    const response = await apiClient.post<ApiResponse<AcademicYear>>("/academic-years", data);
    return response.data;
  },

  async updateAcademicYear(id: number, data: Partial<AcademicYear>): Promise<ApiResponse<AcademicYear>> {
    const response = await apiClient.put<ApiResponse<AcademicYear>>(`/academic-years/${id}`, data);
    return response.data;
  },

  async toggleAcademicYearStatus(id: number, isActive?: boolean): Promise<ApiResponse<AcademicYear>> {
    const response = await apiClient.patch<ApiResponse<AcademicYear>>(
      `/academic-years/${id}/status`,
      null,
      { params: isActive !== undefined ? { isActive } : {} }
    );
    return response.data;
  },

  async getAllSemesters(): Promise<ApiResponse<Semester[]>> {
    const response = await apiClient.get<ApiResponse<Semester[]>>("/academic-years/semesters");
    return response.data;
  },

  async getSemestersByAcademicYear(yearId: number): Promise<ApiResponse<Semester[]>> {
    const response = await apiClient.get<ApiResponse<Semester[]>>(`/academic-years/${yearId}/semesters`);
    return response.data;
  },

  async createSemester(yearId: number, data: Partial<Semester>): Promise<ApiResponse<Semester>> {
    const response = await apiClient.post<ApiResponse<Semester>>(`/academic-years/${yearId}/semesters`, data);
    return response.data;
  },

  async updateSemester(id: number, data: Partial<Semester>): Promise<ApiResponse<Semester>> {
    const response = await apiClient.put<ApiResponse<Semester>>(`/academic-years/semesters/${id}`, data);
    return response.data;
  },

  async toggleSemesterStatus(id: number, isActive?: boolean): Promise<ApiResponse<Semester>> {
    const response = await apiClient.patch<ApiResponse<Semester>>(
      `/academic-years/semesters/${id}/status`,
      null,
      { params: isActive !== undefined ? { isActive } : {} }
    );
    return response.data;
  },

  // Courses
  async getCourses(options?: {
    departmentId?: number;
    programId?: number;
    yearLevel?: number;
  }): Promise<ApiResponse<Course[]>> {
    const params: Record<string, number> = {};
    if (options?.departmentId !== undefined) params.departmentId = options.departmentId;
    if (options?.programId !== undefined) params.programId = options.programId;
    if (options?.yearLevel !== undefined) params.yearLevel = options.yearLevel;
    const response = await apiClient.get<ApiResponse<Course[]>>("/courses", { params });
    return response.data;
  },

  async createCourse(data: Partial<Course>): Promise<ApiResponse<Course>> {
    const response = await apiClient.post<ApiResponse<Course>>("/courses", data);
    return response.data;
  },

  async updateCourse(id: number, data: Partial<Course>): Promise<ApiResponse<Course>> {
    const response = await apiClient.put<ApiResponse<Course>>(`/courses/${id}`, data);
    return response.data;
  },

  async deleteCourse(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/courses/${id}`);
    return response.data;
  },

  // Course Assignments
  async getCourseOfferings(
    semesterId?: number,
    programId?: number,
    departmentId?: number,
    instructorId?: number
  ): Promise<ApiResponse<CourseOffering[]>> {
    const params: Record<string, number> = {};
    if (semesterId !== undefined) params.semesterId = semesterId;
    if (programId !== undefined) params.programId = programId;
    if (departmentId !== undefined) params.departmentId = departmentId;
    if (instructorId !== undefined) params.instructorId = instructorId;
    const response = await apiClient.get<ApiResponse<CourseOffering[]>>("/course-offerings", {
      params,
    });
    return response.data;
  },

  async getOfferingById(id: number): Promise<ApiResponse<CourseOffering>> {
    const response = await apiClient.get<ApiResponse<CourseOffering>>(`/course-offerings/${id}`);
    return response.data;
  },

  async getOfferingEnrolledStudents(offeringId: number, activeOnly?: boolean): Promise<ApiResponse<Enrollment[]>> {
    const response = await apiClient.get<ApiResponse<Enrollment[]>>(`/course-offerings/${offeringId}/students`, {
      params: activeOnly !== undefined ? { activeOnly } : {},
    });
    return response.data;
  },

  async getMyAssignedOfferings(): Promise<ApiResponse<CourseOffering[]>> {
    const response = await apiClient.get<ApiResponse<CourseOffering[]>>("/course-offerings/my-assigned");
    return response.data;
  },

  async createOffering(data: Partial<CourseOffering>): Promise<ApiResponse<CourseOffering>> {
    const response = await apiClient.post<ApiResponse<CourseOffering>>("/course-offerings", data);
    return response.data;
  },

  async updateOffering(id: number, data: Partial<CourseOffering>): Promise<ApiResponse<CourseOffering>> {
    const response = await apiClient.put<ApiResponse<CourseOffering>>(`/course-offerings/${id}`, data);
    return response.data;
  },

  async toggleOfferingStatus(id: number, isActive?: boolean): Promise<ApiResponse<CourseOffering>> {
    const response = await apiClient.patch<ApiResponse<CourseOffering>>(
      `/course-offerings/${id}/status`,
      null,
      { params: isActive !== undefined ? { isActive } : {} }
    );
    return response.data;
  },

  async deactivateOffering(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/course-offerings/${id}`);
    return response.data;
  },

  // Enrollments
  async getEnrollments(
    courseOfferingId?: number,
    options?: { studentId?: number; activeOnly?: boolean }
  ): Promise<ApiResponse<Enrollment[]>> {
    const params: Record<string, number | boolean> = {};
    if (courseOfferingId !== undefined) params.courseOfferingId = courseOfferingId;
    if (options?.studentId !== undefined) params.studentId = options.studentId;
    if (options?.activeOnly !== undefined) params.activeOnly = options.activeOnly;
    const response = await apiClient.get<ApiResponse<Enrollment[]>>("/enrollments", {
      params,
    });
    return response.data;
  },

  async getMyEnrolledCourses(): Promise<ApiResponse<Enrollment[]>> {
    const response = await apiClient.get<ApiResponse<Enrollment[]>>("/enrollments/my-courses");
    return response.data;
  },

  async getMyStudents(): Promise<ApiResponse<Enrollment[]>> {
    const response = await apiClient.get<ApiResponse<Enrollment[]>>("/enrollments/my-students");
    return response.data;
  },

  async enrollStudent(
    studentId: number,
    courseOfferingId: number,
    options?: {
      reason?: string;
      allowCrossDepartment?: boolean;
      enrollmentSource?: "AUTOMATIC_REVIEW" | "MANUAL" | "BULK_CSV";
    }
  ): Promise<ApiResponse<Enrollment>> {
    const response = await apiClient.post<ApiResponse<Enrollment>>("/enrollments", {
      studentId,
      courseOfferingId,
      reason: options?.reason,
      allowCrossDepartment: options?.allowCrossDepartment,
      enrollmentSource: options?.enrollmentSource,
    });
    return response.data;
  },

  async getEligibleStudents(
    courseOfferingId: number,
    includeAllStudents = false,
    includeAllSections = false
  ): Promise<ApiResponse<EligibleStudent[]>> {
    const response = await apiClient.get<ApiResponse<EligibleStudent[]>>("/enrollments/eligible", {
      params: { courseOfferingId, includeAllStudents, includeAllSections },
    });
    return response.data;
  },

  async confirmBulkEnrollment(
    request: BulkEnrollmentRequest
  ): Promise<ApiResponse<BulkEnrollmentResult>> {
    const response = await apiClient.post<ApiResponse<BulkEnrollmentResult>>("/enrollments/bulk", request);
    return response.data;
  },

  async dropEnrollment(enrollmentId: number, reason?: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/enrollments/${enrollmentId}`, {
      params: reason ? { reason } : {},
    });
    return response.data;
  },

  // Students & Bulk Import
  async getAllStudents(
    filter?:
      | number
      | {
          programId?: number;
          departmentId?: number;
          academicYearId?: number;
          yearOfStudy?: number;
          section?: string;
          isActive?: boolean;
        }
  ): Promise<ApiResponse<Student[]>> {
    const params: Record<string, string | number | boolean> = {};
    if (typeof filter === "number") {
      params.programId = filter;
    } else if (filter) {
      if (filter.programId !== undefined) params.programId = filter.programId;
      if (filter.departmentId !== undefined) params.departmentId = filter.departmentId;
      if (filter.academicYearId !== undefined) params.academicYearId = filter.academicYearId;
      if (filter.yearOfStudy !== undefined) params.yearOfStudy = filter.yearOfStudy;
      if (filter.section) params.section = filter.section;
      if (filter.isActive !== undefined) params.isActive = filter.isActive;
    }
    const response = await apiClient.get<ApiResponse<Student[]>>("/students", {
      params,
    });
    return response.data;
  },

  async getStudentById(id: number): Promise<ApiResponse<Student>> {
    const response = await apiClient.get<ApiResponse<Student>>(`/students/${id}`);
    return response.data;
  },

  async getMyStudentProfile(): Promise<ApiResponse<Student>> {
    const response = await apiClient.get<ApiResponse<Student>>("/students/my-profile");
    return response.data;
  },

  async createStudent(data: Partial<Student>): Promise<ApiResponse<Student>> {
    const response = await apiClient.post<ApiResponse<Student>>("/students", data);
    return response.data;
  },

  async updateStudent(id: number, data: Partial<Student>): Promise<ApiResponse<Student>> {
    const response = await apiClient.put<ApiResponse<Student>>(`/students/${id}`, data);
    return response.data;
  },

  async toggleStudentStatus(id: number, isActive?: boolean): Promise<ApiResponse<Student>> {
    const response = await apiClient.patch<ApiResponse<Student>>(
      `/students/${id}/status`,
      null,
      { params: isActive !== undefined ? { isActive } : {} }
    );
    return response.data;
  },

  async importStudentsCsv(
    file: File,
    options?: {
      programId?: number;
      departmentId?: number;
      academicYearId?: number;
      yearOfStudy?: number;
      section?: string;
      courseOfferingId?: number;
    }
  ): Promise<ApiResponse<BulkImportResult>> {
    const formData = new FormData();
    formData.append("file", file);
    const params: Record<string, string | number> = {};
    if (options?.programId !== undefined) params.programId = options.programId;
    if (options?.departmentId !== undefined) params.departmentId = options.departmentId;
    if (options?.academicYearId !== undefined) params.academicYearId = options.academicYearId;
    if (options?.yearOfStudy !== undefined) params.yearOfStudy = options.yearOfStudy;
    if (options?.section) params.section = options.section;
    if (options?.courseOfferingId !== undefined) params.courseOfferingId = options.courseOfferingId;
    const response = await apiClient.post<ApiResponse<BulkImportResult>>("/students/import-csv", formData, {
      params,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  // Instructors
  async getAllInstructors(options?: {
    programId?: number;
    departmentId?: number;
    courseOfferingId?: number;
  }): Promise<ApiResponse<Instructor[]>> {
    const params: Record<string, number> = {};
    if (options?.programId !== undefined) params.programId = options.programId;
    if (options?.departmentId !== undefined) params.departmentId = options.departmentId;
    if (options?.courseOfferingId !== undefined) params.courseOfferingId = options.courseOfferingId;
    const response = await apiClient.get<ApiResponse<Instructor[]>>("/instructors", {
      params,
    });
    return response.data;
  },

  async getInstructorById(id: number): Promise<ApiResponse<Instructor>> {
    const response = await apiClient.get<ApiResponse<Instructor>>(`/instructors/${id}`);
    return response.data;
  },

  async createInstructor(data: Partial<Instructor>): Promise<ApiResponse<Instructor>> {
    const response = await apiClient.post<ApiResponse<Instructor>>("/instructors", data);
    return response.data;
  },

  async updateInstructor(id: number, data: Partial<Instructor>): Promise<ApiResponse<Instructor>> {
    const response = await apiClient.put<ApiResponse<Instructor>>(`/instructors/${id}`, data);
    return response.data;
  },
};
