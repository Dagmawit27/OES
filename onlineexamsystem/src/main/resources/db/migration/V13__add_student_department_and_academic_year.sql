ALTER TABLE students
    ADD COLUMN IF NOT EXISTS department_id BIGINT REFERENCES departments(id),
    ADD COLUMN IF NOT EXISTS academic_year_id BIGINT REFERENCES academic_years(id);

CREATE INDEX IF NOT EXISTS idx_students_dept_year_level
    ON students(department_id, academic_year_id, year_of_study);
