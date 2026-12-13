"use client";

import React, { useMemo } from "react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MathText } from "@/components/exam/MathText";
import { QuestionGradingOption } from "@/types/result";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Check,
  X,
  ShieldCheck,
  Calendar,
  FileCheck2,
  Clock,
  User,
} from "lucide-react";

export interface ExamReviewQuestionItem {
  examQuestionId?: number;
  questionOrder?: number;
  questionText: string;
  questionType?: string;
  awardedMarks: number | null;
  maximumMarks: number | null;
  feedback?: string | null;
  isAutoGraded?: boolean;
  studentAnswerText?: string | null;
  options?: QuestionGradingOption[];
}

export interface ExamAnswerReviewProps {
  title: string;
  courseCode?: string;
  courseName?: string;
  studentName?: string;
  registrationNumber?: string;
  statusBadgeText?: string;
  earnedMarks: number | null;
  totalMarks: number;
  publishedAt?: string | null;
  gradedAt?: string | null;
  questions: ExamReviewQuestionItem[];
}

export function ExamAnswerReview({
  title,
  courseCode,
  courseName,
  studentName,
  registrationNumber,
  statusBadgeText = "Official Answer Review",
  earnedMarks,
  totalMarks,
  publishedAt,
  gradedAt,
  questions,
}: ExamAnswerReviewProps) {
  const stats = useMemo(() => {
    const total = questions.length;
    let correct = 0;
    let partial = 0;
    let incorrect = 0;
    let pending = 0;

    questions.forEach((d) => {
      if (d.awardedMarks === null || d.awardedMarks === undefined) {
        pending++;
        return;
      }
      const awarded = Number(d.awardedMarks);
      const max = d.maximumMarks !== null && d.maximumMarks !== undefined ? Number(d.maximumMarks) : 0;
      if (max > 0 && awarded >= max) {
        correct++;
      } else if (awarded > 0 && awarded < max) {
        partial++;
      } else {
        incorrect++;
      }
    });

    const scorePercent =
      totalMarks > 0 && earnedMarks !== null && earnedMarks !== undefined
        ? Math.round((Number(earnedMarks) / Number(totalMarks)) * 100)
        : null;

    return { total, correct, partial, incorrect, pending, scorePercent };
  }, [questions, earnedMarks, totalMarks]);

  const sortedQuestions = useMemo(() => {
    return [...questions].sort((a, b) => (a.questionOrder ?? 0) - (b.questionOrder ?? 0));
  }, [questions]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Score & Status Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 sm:p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {courseCode && (
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-white/20 text-white">
                    {courseCode}
                  </span>
                )}
                <Badge className="bg-emerald-500 text-white font-semibold text-xs border-0 gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {statusBadgeText}
                </Badge>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-blue-100 font-medium">
                {courseName && <span>{courseName}</span>}
                {(studentName || registrationNumber) && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 px-2.5 py-0.5 rounded-full text-white">
                    <User className="w-3.5 h-3.5" />
                    {studentName}
                    {registrationNumber ? ` (${registrationNumber})` : ""}
                  </span>
                )}
              </div>
            </div>

            {/* Score Box */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/20 text-center sm:text-right shrink-0">
              <span className="text-[11px] font-bold text-blue-100 uppercase tracking-wider block">
                Awarded Marks
              </span>
              <div className="text-3xl sm:text-4xl font-black font-mono mt-0.5">
                {earnedMarks !== null && earnedMarks !== undefined
                  ? Number(earnedMarks).toFixed(2)
                  : "Pending"}
                <span className="text-base text-blue-100 font-normal">
                  {" "}
                  / {Number(totalMarks || 0).toFixed(2)}
                </span>
              </div>
              <span className="inline-block mt-1 text-xs font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                {stats.scorePercent !== null ? `${stats.scorePercent}% Score` : "Pending Grading"}
              </span>
            </div>
          </div>
        </div>

        {/* Stat summary pills */}
        <div className="p-4 sm:p-6 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-slate-500" />
              <span>
                Total Questions: <strong className="text-slate-900">{stats.total}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                Correct: <strong className="text-emerald-800">{stats.correct}</strong>
              </span>
            </div>
            {stats.partial > 0 && (
              <div className="flex items-center gap-2 text-amber-700">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>
                  Partially Correct: <strong className="text-amber-800">{stats.partial}</strong>
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-rose-700">
              <XCircle className="w-4 h-4 text-rose-600" />
              <span>
                Incorrect: <strong className="text-rose-800">{stats.incorrect}</strong>
              </span>
            </div>
            {stats.pending > 0 && (
              <div className="flex items-center gap-2 text-amber-700">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>
                  Pending Manual Grade: <strong className="text-amber-800">{stats.pending}</strong>
                </span>
              </div>
            )}
          </div>

          {(publishedAt || gradedAt) && (
            <div className="flex items-center gap-1.5 text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {publishedAt ? "Published" : "Graded"}:{" "}
                {new Date(publishedAt || gradedAt || "").toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Answer Key Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-white rounded-2xl border border-slate-200 text-xs">
        <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
          Review Legend:
        </span>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
            <span>Correct Answer</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-800">
            <span className="w-4 h-4 rounded bg-emerald-100 border border-emerald-400 flex items-center justify-center text-[10px] text-emerald-700 font-bold">
              ✓
            </span>
            <span>Selected Answer (Correct)</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-700">
            <span className="w-4 h-4 rounded bg-rose-100 border border-rose-400 flex items-center justify-center text-[10px] text-rose-700 font-bold">
              ✗
            </span>
            <span>Selected Answer (Incorrect)</span>
          </div>
        </div>
      </div>

      {/* Question-by-Question List */}
      <div className="space-y-5">
        {sortedQuestions.map((item, idx) => {
          const hasGrade = item.awardedMarks !== null && item.awardedMarks !== undefined;
          const awarded = hasGrade ? Number(item.awardedMarks) : null;
          const max = item.maximumMarks !== null && item.maximumMarks !== undefined ? Number(item.maximumMarks) : 0;
          const isFullMarks = awarded !== null && max > 0 && awarded >= max;
          const isPartialMarks = awarded !== null && max > 0 && awarded > 0 && awarded < max;

          const options = [...(item.options || [])].sort(
            (a, b) => (a.optionOrder ?? 0) - (b.optionOrder ?? 0)
          );

          return (
            <Card
              key={item.examQuestionId || idx}
              className="bg-white border-slate-200 rounded-2xl overflow-hidden shadow-2xs transition-all"
            >
              {/* Question Header */}
              <CardHeader className="bg-slate-50/70 border-b border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                    Question {item.questionOrder ?? idx + 1}
                  </span>

                  {item.questionType && (
                    <Badge variant="outline" className="text-[10px] uppercase font-mono text-slate-600 bg-white">
                      {item.questionType.replace(/_/g, " ")}
                    </Badge>
                  )}

                  {item.isAutoGraded && (
                    <Badge className="bg-sky-50 text-sky-700 border border-sky-200 text-[10px]">
                      Auto-Graded
                    </Badge>
                  )}
                </div>

                {/* Score Badge */}
                <div className="flex items-center gap-3">
                  {awarded === null ? (
                    <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-xs gap-1 font-bold">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      Pending Grading
                    </Badge>
                  ) : isFullMarks ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Correct
                    </Badge>
                  ) : isPartialMarks ? (
                    <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-xs gap-1 font-bold">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      Partially Correct
                    </Badge>
                  ) : (
                    <Badge className="bg-rose-50 text-rose-700 border border-rose-200 text-xs gap-1 font-bold">
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      Incorrect
                    </Badge>
                  )}

                  <span className="font-mono font-bold text-slate-800 text-xs">
                    {awarded !== null ? awarded.toFixed(2) : "—"} / {max.toFixed(2)} Marks
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-5 sm:p-6 space-y-4">
                <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                  <MathText text={item.questionText} />
                </div>

                {options.length > 0 ? (
                  <div className="space-y-2.5 pt-2">
                    {options.map((opt, optIdx) => {
                      const optionLetter = String.fromCharCode(65 + optIdx);
                      const isCorrect = Boolean(opt.isCorrect);
                      const isSelected = Boolean(opt.isSelectedByStudent);

                      let containerStyle = "bg-white border-slate-200 text-slate-700";
                      let badgeLetterStyle = "bg-slate-100 text-slate-600";

                      if (isSelected && isCorrect) {
                        containerStyle =
                          "bg-emerald-50/80 border-emerald-500 shadow-2xs text-emerald-950 font-medium";
                        badgeLetterStyle = "bg-emerald-600 text-white font-bold";
                      } else if (isSelected && !isCorrect) {
                        containerStyle =
                          "bg-rose-50/80 border-rose-400 shadow-2xs text-rose-950 font-medium";
                        badgeLetterStyle = "bg-rose-600 text-white font-bold";
                      } else if (isCorrect && !isSelected) {
                        containerStyle =
                          "bg-emerald-50/30 border-emerald-400 border-dashed text-emerald-900 font-medium";
                        badgeLetterStyle =
                          "bg-emerald-100 text-emerald-800 font-bold border border-emerald-300";
                      }

                      return (
                        <div
                          key={opt.id || optIdx}
                          className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-xs transition-all ${containerStyle}`}
                        >
                          <div className="flex items-start gap-3 flex-1">
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs ${badgeLetterStyle}`}
                            >
                              {optionLetter}
                            </span>
                            <div className="mt-0.5 flex-1">
                              <MathText text={opt.optionText} />
                              {opt.explanation && (
                                <p className="text-[11px] text-slate-500 mt-1 italic">
                                  Note: {opt.explanation}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                            {isSelected && isCorrect && (
                              <Badge className="bg-emerald-600 text-white text-[10px] gap-1 font-bold shadow-xs">
                                <Check className="w-3 h-3" />
                                Selected (Correct)
                              </Badge>
                            )}
                            {isSelected && !isCorrect && (
                              <Badge className="bg-rose-600 text-white text-[10px] gap-1 font-bold shadow-xs">
                                <X className="w-3 h-3" />
                                Selected (Incorrect)
                              </Badge>
                            )}
                            {isCorrect && !isSelected && (
                              <Badge
                                variant="outline"
                                className="text-emerald-700 border-emerald-300 bg-emerald-50 text-[10px] gap-1 font-bold"
                              >
                                <Check className="w-3 h-3" />
                                Correct Answer
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : item.studentAnswerText ? (
                  <div className="space-y-3 pt-2">
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        Submitted Written Response:
                      </span>
                      <div className="text-xs text-slate-800 font-mono whitespace-pre-wrap">
                        {item.studentAnswerText}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 italic">
                    No response submitted for this question.
                  </div>
                )}

                {item.feedback && (
                  <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-950 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold text-blue-900">
                        Instructor Evaluation Feedback:
                      </strong>
                      <p className="mt-0.5 text-blue-900">{item.feedback}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
