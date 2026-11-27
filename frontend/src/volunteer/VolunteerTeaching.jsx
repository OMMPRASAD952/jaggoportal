import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookCheck,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
  User,
} from "lucide-react";
import JaagoBg from "../admin2/JaagoBg";
import "../signup/signup.css";
import "../auth/auth.css";
import API from "../services/api";

const PERFORMANCE_OPTIONS = [
  { value: "GOOD", label: "Good", tone: "bg-[#edfbf3] text-[#0f4d33] border-[#bcf0da]" },
  { value: "AVERAGE", label: "Average", tone: "bg-[#fef9ed] text-[#8f6515] border-[#fde68a]" },
  {
    value: "POOR",
    label: "Needs Improvement",
    tone: "bg-[#fdf2f2] text-[#9b1c1c] border-[#f8b4b4]",
  },
];

export default function VolunteerTeaching() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [drafts, setDrafts] = useState({});

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/teachers/students/");
      setData(response.data);
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to load today's students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const draftFor = (studentId, existing) =>
    drafts[studentId] || {
      performance: existing?.performance || "GOOD",
      feedback: existing?.feedback || "",
      homework_given: existing?.homework_given ?? true,
    };

  const updateDraft = (studentId, patch, existing) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { ...draftFor(studentId, existing), ...patch },
    }));
  };

  const save = async (studentId) => {
    const draft = draftFor(studentId, null);
    setSavingId(studentId);
    setError("");
    try {
      const response = await API.post("/teachers/progress/", {
        student: studentId,
        performance: draft.performance,
        feedback: draft.feedback,
        homework_given: draft.homework_given,
      });
      setData((prev) => ({
        ...prev,
        students: prev.students.map((row) =>
          row.student_id === studentId ? { ...row, progress: response.data.progress } : row,
        ),
      }));
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to save this student's progress.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="signup-page jaago-page auth-page">
      <JaagoBg />

      <div className="signup-card auth-card" style={{ maxWidth: 780 }}>
        {/* Navigation Bar */}
        <div className="mb-6 flex items-center justify-between border-b border-[#e3d9c7] pb-4">
          <Link
            to="/volunteer/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4d33] transition-colors hover:text-[#176846]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <div className="flex items-center gap-1.5 rounded-full bg-[#edfbf3] px-3 py-1 text-xs font-bold text-[#0f4d33]">
            <GraduationCap className="h-3.5 w-3.5" /> Teaching Workflow
          </div>
        </div>

        {/* Page Header */}
        <div className="signup-header text-left">
          <h1 className="font-serif text-2xl font-bold text-[#1b2d24]">
            Classroom Progress Tracking
          </h1>
          <p className="text-xs text-[#596a60]">
            Evaluate performance, share feedback, and assign homework for each present student.
          </p>
        </div>

        {loading && (
          <div className="py-12 text-center text-sm font-medium text-[#596a60]">
            <Clock className="mx-auto mb-2 h-6 w-6 animate-spin text-[#0f4d33]" />
            Loading assigned students…
          </div>
        )}

        {error && <p className="auth-message auth-error text-left">{error}</p>}
        {!loading && data?.message && <p className="auth-message text-left">{data.message}</p>}

        {!loading && data?.students?.length ? (
          <div className="space-y-4 text-left">
            <div className="flex items-center justify-between text-xs font-semibold text-[#596a60]">
              <span>Present Students ({data.students.length})</span>
              <span>
                Saved: {data.students.filter((s) => Boolean(s.progress)).length} /{" "}
                {data.students.length}
              </span>
            </div>

            {data.students.map((row) => {
              const draft = draftFor(row.student_id, row.progress);
              const saved = Boolean(row.progress);
              return (
                <div
                  key={row.student_id}
                  className="rounded-2xl border border-[#e3d9c7] bg-[#fbf9f4] p-5 transition-all hover:border-[#0f4d33]/40 hover:shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3d9c7] pb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-serif font-bold text-[#0f4d33] shadow-2xs border border-[#e3d9c7]">
                        {row.name ? row.name.substring(0, 2).toUpperCase() : "ST"}
                      </div>
                      <div>
                        <strong className="text-base font-bold text-[#1b2d24]">{row.name}</strong>
                        <div className="text-xs text-[#596a60]">
                          Roll No:{" "}
                          <span className="font-mono font-bold text-[#0f4d33]">{row.roll_no}</span>{" "}
                          · Class {row.class}
                        </div>
                      </div>
                    </div>

                    {saved && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#edfbf3] px-2.5 py-0.5 text-xs font-bold text-[#0f4d33] border border-[#bcf0da]">
                        <Check className="h-3.5 w-3.5" /> Progress Logged
                      </span>
                    )}
                  </div>

                  {/* Form Controls */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Performance Choice */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#1b2d24]">
                        Classroom Performance
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PERFORMANCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              updateDraft(row.student_id, { performance: opt.value }, row.progress)
                            }
                            className={`rounded-lg border py-2 text-xs font-bold transition-all ${
                              draft.performance === opt.value
                                ? `${opt.tone} shadow-xs scale-102`
                                : "border-[#ded3c1] bg-white text-[#596a60] hover:bg-[#f6f2e9]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Feedback */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#1b2d24]">
                        Learning Feedback / Note
                      </label>
                      <input
                        type="text"
                        value={draft.feedback}
                        placeholder="e.g. Understood chapter well, practiced math problems"
                        onChange={(e) =>
                          updateDraft(row.student_id, { feedback: e.target.value }, row.progress)
                        }
                        className="jaago-input text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#e3d9c7]/60">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#1b2d24]">
                      <input
                        type="checkbox"
                        checked={draft.homework_given}
                        onChange={(e) =>
                          updateDraft(
                            row.student_id,
                            { homework_given: e.target.checked },
                            row.progress,
                          )
                        }
                        className="h-4 w-4 rounded accent-[#0f4d33]"
                      />
                      Homework Given Today
                    </label>

                    <button
                      className="jaago-btn-primary rounded-xl px-5 py-2 text-xs font-bold shadow-xs"
                      type="button"
                      disabled={savingId === row.student_id}
                      onClick={() => save(row.student_id)}
                    >
                      {savingId === row.student_id
                        ? "Saving…"
                        : saved
                          ? "Update Progress"
                          : "Save Progress"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {!loading && data && data.students?.length === 0 && (
          <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-8 text-center text-xs text-[#596a60]">
            <User className="mx-auto mb-2 h-8 w-8 text-[#d4a338]" />
            No students are marked present in your assigned class today. Please check with Admin 1
            for attendance status.
          </div>
        )}
      </div>
    </div>
  );
}
