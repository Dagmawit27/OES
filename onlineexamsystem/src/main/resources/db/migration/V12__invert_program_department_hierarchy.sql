-- V12__invert_program_department_hierarchy.sql
-- Establish strict hierarchy: Program -> Department -> Course (no sharing across programs or departments)

ALTER TABLE departments
    ADD COLUMN IF NOT EXISTS program_id BIGINT REFERENCES programs(id) ON DELETE RESTRICT;

UPDATE departments d
SET program_id = (
    SELECT p.id
    FROM programs p
    WHERE p.department_id = d.id
    ORDER BY p.id ASC
    LIMIT 1
)
WHERE d.program_id IS NULL;

ALTER TABLE departments
    ALTER COLUMN program_id SET NOT NULL;

-- Allow the same department name under different programs (department code stays unique)
ALTER TABLE departments
    DROP CONSTRAINT IF EXISTS departments_name_key;

ALTER TABLE departments
    ADD CONSTRAINT uk_departments_program_name UNIQUE (program_id, name);

CREATE INDEX IF NOT EXISTS idx_departments_program ON departments(program_id);

DROP INDEX IF EXISTS idx_programs_dept;

ALTER TABLE programs
    DROP COLUMN IF EXISTS department_id;
