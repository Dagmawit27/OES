package com.oes.onlineexamsystem.academic.repository;

import com.oes.onlineexamsystem.academic.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByUserId(Long userId);
    Optional<Student> findByRegistrationNumberIgnoreCase(String registrationNumber);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
    boolean existsByUserId(Long userId);
    List<Student> findByProgramId(Long programId);
    List<Student> findByDepartmentIdAndAcademicYearId(Long departmentId, Long academicYearId);

    @Query("""
            SELECT s FROM Student s
            WHERE (:programId IS NULL OR s.program.id = :programId)
              AND (:departmentId IS NULL OR s.department.id = :departmentId)
              AND (:academicYearId IS NULL OR s.academicYear.id = :academicYearId)
              AND (:yearOfStudy IS NULL OR s.yearOfStudy = :yearOfStudy)
              AND (:section IS NULL OR UPPER(s.section) = :section)
              AND (:isActive IS NULL OR s.isActive = :isActive)
            """)
    List<Student> findScopedStudents(
            @Param("programId") Long programId,
            @Param("departmentId") Long departmentId,
            @Param("academicYearId") Long academicYearId,
            @Param("yearOfStudy") Integer yearOfStudy,
            @Param("section") String section,
            @Param("isActive") Boolean isActive
    );
}
