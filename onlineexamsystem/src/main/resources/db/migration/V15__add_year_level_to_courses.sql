-- V15: Add curriculum year_level column to catalog courses (default existing courses to Year 1)

ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS year_level INTEGER NOT NULL DEFAULT 1;

UPDATE courses
SET year_level = 1
WHERE year_level IS NULL;

CREATE INDEX IF NOT EXISTS idx_courses_dept_year
    ON courses(department_id, year_level, is_active);
