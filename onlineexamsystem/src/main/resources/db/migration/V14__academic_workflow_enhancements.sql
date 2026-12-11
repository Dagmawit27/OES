-- V14: Complete Academic Management Workflow Enhancements

ALTER TABLE academic_years
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE semesters
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE students
    ADD COLUMN IF NOT EXISTS admission_academic_year_id BIGINT REFERENCES academic_years(id),
    ADD COLUMN IF NOT EXISTS section VARCHAR(20) NOT NULL DEFAULT 'A',
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE students
SET admission_academic_year_id = academic_year_id
WHERE admission_academic_year_id IS NULL
  AND academic_year_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_students_cohort
    ON students(program_id, department_id, academic_year_id, year_of_study, section, is_active);

ALTER TABLE enrollments
    ADD COLUMN IF NOT EXISTS enrollment_source VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS created_by_id BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS reason TEXT;

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_user_id BIGINT,
    actor_email VARCHAR(150),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT,
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_entity
    ON admin_audit_logs(entity_type, entity_id, created_at DESC);
