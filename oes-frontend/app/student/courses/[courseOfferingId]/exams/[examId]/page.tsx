"use client";

import React, { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExamAnswerReview } from "@/components/exam/ExamAnswerReview";
import { resultApi } from "@/lib/api/result";
import { StudentCourseResults, StudentExamResult } from "@/types/result";
import { ChevronLeft, HelpCircle } from "lucide-react";
import { toast } from "sonner";

function StudentExamDetailReviewContent() {
  const params = useParams();
  const courseOfferingId = params?.courseOfferingId ? Number(params.courseOfferingId) : null;
  const examId = params?.examId ? Number(params.examId) : null;

  const [courseResults, setCourseResults] = useState<StudentCourseResults[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true);
      try {
        const res = await resultApi.getStudentResults();
        if (res.success && res.data) {
          setCourseResults(res.data);
        }
      } catch {
        toast.error("Failed to load examination results.");
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [courseOfferingId, examId]);

  const currentCourse = useMemo(() => {
    if (!courseOfferingId) return null;
    return courseResults.find((c) => c.courseId === courseOfferingId) || null;
  }, [courseResults, courseOfferingId]);

  const currentExam = useMemo<StudentExamResult | null>(() => {
    if (!currentCourse || !examId) return null;
    return currentCourse.examinations?.find((e) => e.examinationId === examId) || null;
  }, [currentCourse, examId]);

  return (
    <DashboardShell allowedRoles={["ROLE_STUDENT", "ROLE_ADMIN"]}>
      <div className="space-y-6 max-w-5xl mx-auto pb-16">
        <div className="flex items-center justify-between gap-4">
          <Link href={`/student/courses/${courseOfferingId}`}>
            <Button variant="outline" size="sm" className="gap-2 bg-white border-slate-200 text-slate-700">
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Course Examinations</span>
            </Button>
          </Link>

          <div className="text-xs text-slate-500 font-medium hidden sm:block">
            <span>My Courses</span> &gt;{" "}
            <span className="font-mono text-slate-800">{currentCourse?.courseCode || "COURSE"}</span> &gt;{" "}
            <span className="text-slate-800">{currentExam?.examinationTitle || "Examination"}</span> &gt;{" "}
            <span className="text-blue-600 font-semibold">Answer Review</span>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
            <p className="text-xs text-slate-500">Loading verified question and answer review...</p>
          </div>
        ) : !currentExam ? (
          <Card className="border-dashed border-2 border-slate-200 py-16 text-center bg-white rounded-2xl">
            <CardContent className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <HelpCircle className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Examination Record Not Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Could not find examination results for the requested sitting. Please return to the course exams list.
              </p>
            </CardContent>
          </Card>
        ) : (
          <ExamAnswerReview
            title={currentExam.examinationTitle}
            courseCode={currentCourse?.courseCode}
            courseName={currentCourse?.courseName}
            statusBadgeText="Officer Approved & Published"
            earnedMarks={currentExam.earnedMarks}
            totalMarks={Number(currentExam.totalMarks)}
            publishedAt={currentExam.publishedAt}
            questions={currentExam.details || []}
          />
        )}
      </div>
    </DashboardShell>
  );
}

export default function StudentExamDetailReviewPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell allowedRoles={["ROLE_STUDENT", "ROLE_ADMIN"]}>
          <div className="py-20 flex justify-center items-center">
            <div className="w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          </div>
        </DashboardShell>
      }
    >
      <StudentExamDetailReviewContent />
    </Suspense>
  );
}
