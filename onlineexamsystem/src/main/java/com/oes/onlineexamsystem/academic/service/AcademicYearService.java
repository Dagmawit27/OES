package com.oes.onlineexamsystem.academic.service;

import com.oes.onlineexamsystem.academic.dto.AcademicYearDto;
import com.oes.onlineexamsystem.academic.dto.SemesterDto;
import com.oes.onlineexamsystem.academic.entity.AcademicYear;
import com.oes.onlineexamsystem.academic.entity.Semester;
import com.oes.onlineexamsystem.academic.repository.AcademicYearRepository;
import com.oes.onlineexamsystem.academic.repository.SemesterRepository;
import com.oes.onlineexamsystem.common.exception.BusinessRuleException;
import com.oes.onlineexamsystem.common.exception.DuplicateResourceException;
import com.oes.onlineexamsystem.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching; 

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AcademicYearService {

    private final AcademicYearRepository academicYearRepository;
    private final SemesterRepository semesterRepository;

    public AcademicYearService(AcademicYearRepository academicYearRepository, SemesterRepository semesterRepository) {
        this.academicYearRepository = academicYearRepository;
        this.semesterRepository = semesterRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "academicYears", key = "'all'")
    public List<AcademicYearDto> getAllAcademicYears() {
        return academicYearRepository.findAll().stream()
                .map(AcademicYearDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "semesters", key = "'all'")
    public List<SemesterDto> getAllSemesters() {
        return semesterRepository.findAll().stream()
                .map(SemesterDto::fromEntity)
                .toList();
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "academicYears", allEntries = true),
        @CacheEvict(value = "semesters", allEntries = true),
        @CacheEvict(value = "semestersByAcademicYear", allEntries = true)
    })
    public AcademicYearDto createAcademicYear(AcademicYearDto dto) {
        LocalDate today = LocalDate.now();
        if (dto.getStartDate().isBefore(today)) {
            throw new BusinessRuleException("Academic years cannot start in the past (start date must be today or later)");
        }
        if (!dto.getEndDate().isAfter(dto.getStartDate())) {
            throw new BusinessRuleException("Academic year end date must be after start date");
        }
        if (academicYearRepository.existsByName(dto.getName().trim())) {
            throw new DuplicateResourceException("AcademicYear", "name", dto.getName());
        }

        AcademicYear year = AcademicYear.builder()
                .name(dto.getName().trim())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .isCurrent(false)
                .build();

        return AcademicYearDto.fromEntity(academicYearRepository.save(year));
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "semestersByAcademicYear", key = "#academicYearId")
    public List<SemesterDto> getSemestersByAcademicYear(Long academicYearId) {
        return semesterRepository.findByAcademicYearId(academicYearId).stream()
                .map(SemesterDto::fromEntity)
                .toList();
    }

    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "semestersByAcademicYear", allEntries = true),
        @CacheEvict(value = "semesters", allEntries = true)
    })
    public SemesterDto createSemester(SemesterDto dto) {
        LocalDate today = LocalDate.now();
        if (dto.getStartDate().isBefore(today)) {
            throw new BusinessRuleException("Semesters cannot start in the past (start date must be today or later)");
        }
        if (!dto.getEndDate().isAfter(dto.getStartDate())) {
            throw new BusinessRuleException("Semester end date must be after start date");
        }
        if (semesterRepository.existsByAcademicYearIdAndSemesterNumber(dto.getAcademicYearId(), dto.getSemesterNumber())) {
            throw new DuplicateResourceException("Semester", "semesterNumber", dto.getSemesterNumber());
        }

        AcademicYear academicYear = academicYearRepository.findById(dto.getAcademicYearId())
                .orElseThrow(() -> new ResourceNotFoundException("AcademicYear", "id", dto.getAcademicYearId()));

        if (dto.getStartDate().isBefore(academicYear.getStartDate())
                || dto.getEndDate().isAfter(academicYear.getEndDate())) {
            throw new BusinessRuleException("Semester dates (" + dto.getStartDate() + " to " + dto.getEndDate()
                    + ") must stay inside the selected Academic Year '" + academicYear.getName()
                    + "' (" + academicYear.getStartDate() + " to " + academicYear.getEndDate() + ").");
        }

        List<Semester> existingSemesters = semesterRepository.findByAcademicYearId(academicYear.getId());
        for (Semester existing : existingSemesters) {
            boolean overlaps = !dto.getEndDate().isBefore(existing.getStartDate())
                    && !dto.getStartDate().isAfter(existing.getEndDate());
            if (overlaps) {
                throw new BusinessRuleException("Semester dates overlap with existing semester '"
                        + existing.getName() + "' (" + existing.getStartDate() + " to " + existing.getEndDate() + ").");
            }
        }

        Semester semester = Semester.builder()
                .academicYear(academicYear)
                .name(dto.getName().trim())
                .semesterNumber(dto.getSemesterNumber())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .isCurrent(false)
                .build();

        return SemesterDto.fromEntity(semesterRepository.save(semester));
    }

    /**
     * Validates that exams and schedules only target the currently active calendar semester
     * (or, if no semester spans today yet, only the single next upcoming semester),
     * and that any scheduled date falls within the semester boundaries.
     */
    @Transactional(readOnly = true)
    public void validateSemesterAllowedForExam(Semester targetSemester, LocalDate scheduledDate) {
        if (targetSemester == null) {
            return;
        }

        LocalDate today = LocalDate.now();
        if (targetSemester.getEndDate() != null && targetSemester.getEndDate().isBefore(today)) {
            throw new BusinessRuleException("Cannot create or schedule an examination in completed semester '"
                    + targetSemester.getName() + "' (ended " + targetSemester.getEndDate() + ").");
        }

        List<Semester> allSemesters = semesterRepository.findAll();
        List<Semester> activeSemesters = allSemesters.stream()
                .filter(s -> s.getStartDate() != null && s.getEndDate() != null
                        && !today.isBefore(s.getStartDate()) && !today.isAfter(s.getEndDate()))
                .toList();

        if (!activeSemesters.isEmpty()) {
            boolean matchesActive = activeSemesters.stream()
                    .anyMatch(s -> s.getId().equals(targetSemester.getId()));
            if (!matchesActive) {
                String activeNames = activeSemesters.stream()
                        .map(s -> s.getName() + " (" + s.getStartDate() + " to " + s.getEndDate() + ")")
                        .collect(Collectors.joining(", "));
                throw new BusinessRuleException("Only the currently active semester (" + activeNames
                        + ") allows creating or scheduling examinations. '" + targetSemester.getName()
                        + "' is locked until its active term begins.");
            }
        } else {
            var nextUpcoming = allSemesters.stream()
                    .filter(s -> s.getStartDate() != null && s.getStartDate().isAfter(today))
                    .sorted(Comparator.comparing(Semester::getStartDate)
                            .thenComparing(Semester::getSemesterNumber))
                    .findFirst();

            if (nextUpcoming.isPresent() && !nextUpcoming.get().getId().equals(targetSemester.getId())) {
                Semester next = nextUpcoming.get();
                throw new BusinessRuleException("Only the next upcoming semester ('" + next.getName()
                        + "', " + next.getStartDate() + " to " + next.getEndDate()
                        + ") can be prepared before the term starts. Later semesters such as '"
                        + targetSemester.getName() + "' are locked.");
            }
        }

        if (scheduledDate != null && targetSemester.getStartDate() != null && targetSemester.getEndDate() != null) {
            if (scheduledDate.isBefore(targetSemester.getStartDate())
                    || scheduledDate.isAfter(targetSemester.getEndDate())) {
                throw new BusinessRuleException("Scheduled examination date (" + scheduledDate
                        + ") must fall inside '" + targetSemester.getName() + "' dates ("
                        + targetSemester.getStartDate() + " to " + targetSemester.getEndDate() + ").");
            }
        }
    }
}
