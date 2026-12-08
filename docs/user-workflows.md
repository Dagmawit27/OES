# User Workflows — College Online Examination System (OES)

## Actor Roles
1. **Administrator:** System configuration, user accounts, academic structure, and course offerings.
2. **Exam Officer:** Examination review, approvals, scheduling, student eligibility, real-time exam monitoring, and result approvals.
3. **Instructor:** Question bank authoring, exam authoring & submission, manual grading of subjective answers, and course result inspection.
4. **Student:** Course enrollment viewing, taking scheduled examinations with automatic answer autosave, and viewing published results.

## End-to-End Examination Lifecycle Workflow

```
[ Instructor ]
   │
   ├─► 1. Creates Questions in Question Bank (MCQ, True/False, Short Answer, Essay)
   ├─► 2. Creates Examination Draft & associates questions with marks
   └─► 3. Submits Examination for Approval (Status: SUBMITTED)
   │
[ Exam Officer ]
   │
   ├─► 4. Reviews Examination (Marks, questions, duration)
   ├─► 5. Approves Examination (Status: APPROVED)
   ├─► 6. Creates Exam Schedule (Start time, end time, duration)
   └─► 7. Assigns Student Eligibility (Enrollment verification)
   │
[ Student ]
   │
   ├─► 8. Logs in, views available examinations
   ├─► 9. Starts Examination -> Server establishes deadline & session attempt
   ├─► 10. Answers questions -> Autosaved frequently via REST PUT
   └─► 11. Submits Examination -> Server locks submission & auto-grades objective questions
   │
[ Instructor & Exam Officer ]
   │
   ├─► 12. Instructor grades subjective answers (Short answer, Essay)
   ├─► 13. System calculates total score, percentage, and letter grade
   └─► 14. Exam Officer approves and publishes results to students
```
