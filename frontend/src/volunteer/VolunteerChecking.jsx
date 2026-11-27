import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Sparkles,
  User,
  XCircle,
} from "lucide-react";
import JaagoBg from "../admin2/JaagoBg";
import "../signup/signup.css";
import "../auth/auth.css";
import API from "../services/api";

export default function VolunteerChecking() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [drafts, setDrafts] = useState({});

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/teachers/checking/");
      setData(response.data);
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to load today's checking list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const draftFor = (studentId, existing) =>
    drafts[studentId] || {
      homework_status: existing?.homework_status || "DONE",
      feedback: existing?.feedback || "",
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
      const response = await API.post(`/teachers/checking/students/${studentId}/save/`, {
        homework_status: draft.homework_status,
        feedback: draft.feedback,
      });
      setData((prev) => ({
        ...prev,
        students: prev.students.map((row) =>
          row.student === studentId
            ? { ...row, checked: true, checking: response.data.checking }
            : row,
        ),
        students_checked: prev.students.some((row) => row.student === studentId && row.checked)
          ? prev.students_checked
          : prev.students_checked + 1,
        students_pending: prev.students.some((row) => row.student === studentId && row.checked)
          ? prev.students_pending
          : prev.students_pending - 1,
      }));
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to save this student's checking.");
    } finally {
      setSavingId(null);
    }
  };

  const pctComplete =
    data && data.students_present > 0
      ? Math.round((data.students_checked / data.students_present) * 100)
      : 0;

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
          <div className="flex items-center gap-1.5 rounded-full bg-[#fef9ed] px-3 py-1 text-xs font-bold text-[#8f6515] border border-[#fde68a]">
            <FileCheck2 className="h-3.5 w-3.5" /> Homework Checking
          </div>
        </div>

        {/* Page Header */}
        <div className="signup-header text-left">
          <h1 className="font-serif text-2xl font-bold text-[#1b2d24]">Homework Checking Team</h1>
          <p className="text-xs text-[#596a60]">
            Review assignments, verify completion, and log rewards for present students.
          </p>
        </div>

        {loading && (
          <div className="py-12 text-center text-sm font-medium text-[#596a60]">
            <Clock className="mx-auto mb-2 h-6 w-6 animate-spin text-[#0f4d33]" />
            Loading checking assignment…
          </div>
        )}

        {error && <p className="auth-message auth-error text-left">{error}</p>}

        {/* Progress Bar */}
        {!loading && data && (
          <div className="mb-6 rounded-2xl border border-[#e3d9c7] bg-[#fbf9f4] p-5 text-left">
            <div className="flex items-center justify-between text-xs font-bold text-[#1b2d24]">
              <span>Overall Checking Progress</span>
              <span className="text-[#0f4d33]">{pctComplete}% Complete</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#e3d9c7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0f4d33] to-[#166534] transition-all duration-300"
                style={{ width: `${pctComplete}%` }}
              />
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#596a60]">
              <span>
                <strong className="text-[#0f4d33]">{data.students_checked}</strong> Checked
              </span>
              <span>·</span>
              <span>
                <strong className="text-[#8f6515]">{data.students_pending}</strong> Pending
              </span>
              <span>·</span>
              <span>
                <strong>{data.students_present}</strong> Present Total
              </span>
            </div>
          </div>
        )}

        {/* Students list */}
        {!loading && data?.students?.length ? (
          <div className="space-y-4 text-left">
            {data.students.map((row) => {
              const draft = draftFor(row.student, row.checking);
              return (
                <div
                  key={row.student}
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
                          · Class {row.student_class}
                        </div>
                      </div>
                    </div>

                    {row.checked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#edfbf3] px-2.5 py-0.5 text-xs font-bold text-[#0f4d33] border border-[#bcf0da]">
                        <Check className="h-3.5 w-3.5" /> Checked
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Status Toggle */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#1b2d24]">
                        Homework Status
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft(row.student, { homework_status: "DONE" }, row.checking)
                          }
                          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition-all ${
                            draft.homework_status === "DONE"
                              ? "bg-[#edfbf3] text-[#0f4d33] border-[#bcf0da] shadow-xs"
                              : "border-[#ded3c1] bg-white text-[#596a60] hover:bg-[#f6f2e9]"
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Done (+10 XP)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft(row.student, { homework_status: "NOT_DONE" }, row.checking)
                          }
                          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition-all ${
                            draft.homework_status === "NOT_DONE"
                              ? "bg-[#fdf2f2] text-[#9b1c1c] border-[#f8b4b4] shadow-xs"
                              : "border-[#ded3c1] bg-white text-[#596a60] hover:bg-[#f6f2e9]"
                          }`}
                        >
                          <XCircle className="h-4 w-4" /> Not Done
                        </button>
                      </div>
                    </div>

                    {/* Feedback */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#1b2d24]">
                        Feedback Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={draft.feedback}
                        placeholder="e.g. Completed all questions neatly"
                        onChange={(e) =>
                          updateDraft(row.student, { feedback: e.target.value }, row.checking)
                        }
                        className="jaago-input text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end pt-3 border-t border-[#e3d9c7]/60">
                    <button
                      className="jaago-btn-primary rounded-xl px-5 py-2 text-xs font-bold shadow-xs"
                      type="button"
                      disabled={savingId === row.student}
                      onClick={() => save(row.student)}
                    >
                      {savingId === row.student
                        ? "Saving…"
                        : row.checked
                          ? "Update Status"
                          : "Save Record"}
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
            No present students are currently registered in your assigned cohort.
          </div>
        )}
      </div>
    </div>
  );
}
