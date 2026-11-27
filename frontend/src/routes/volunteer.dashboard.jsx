import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Home,
  LogOut,
  Play,
  RotateCcw,
  Sparkles,
  StopCircle,
  User,
  Users,
} from "lucide-react";
import "../signup/signup.css";
import "../auth/auth.css";
import API, { getCurrentUser, logout } from "../services/api";
import JaagoBg from "../admin2/JaagoBg";

export const Route = createFileRoute("/volunteer/dashboard")({
  head: () => ({
    meta: [
      { title: "Volunteer Dashboard — Jaago Teaching Portal" },
      { name: "description", content: "Volunteer dashboard: assignments, work sessions and XP." },
      { property: "og:title", content: "Volunteer Dashboard — Jaago Teaching Portal" },
      {
        property: "og:description",
        content: "Volunteer dashboard: assignments, work sessions and XP.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VolunteerDashboard,
});

function VolunteerDashboard() {
  const navigate = useNavigate();
  const cachedUser = getCurrentUser();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/teachers/dashboard/");
      setDashboard(response.data);
    } catch (err) {
      if (err?.response?.status === 403 && err.response.data?.code === "VOLUNTEER_REMOVED") {
        setError(err.response.data.message || err.response.data.error);
        setRemoved(true);
      } else {
        setError(err?.response?.data?.error || "Unable to load your dashboard. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOut = () => {
    logout();
    navigate({ to: "/teacher/signin" });
  };

  const startSession = async () => {
    setActionLoading(true);
    setActionError("");
    try {
      await API.post("/teachers/session/start/");
      await loadDashboard();
    } catch (err) {
      setActionError(err?.response?.data?.error || "Unable to start work session.");
    } finally {
      setActionLoading(false);
    }
  };

  const endSession = async () => {
    setActionLoading(true);
    setActionError("");
    try {
      await API.post("/teachers/session/end/");
      await loadDashboard();
    } catch (err) {
      setActionError(err?.response?.data?.error || "Unable to end work session.");
    } finally {
      setActionLoading(false);
    }
  };

  const volunteer = dashboard?.volunteer || cachedUser || {};
  const assignment = dashboard?.assignment;
  const workSession = assignment?.work_session;

  return (
    <div className="signup-page jaago-page auth-page">
      <JaagoBg />

      <div className="signup-card auth-card" style={{ maxWidth: 760 }}>
        {/* Top Header Actions */}
        <div className="mb-6 flex items-center justify-between border-b border-[#e3d9c7] pb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4d33] transition-colors hover:text-[#176846]"
          >
            <Home className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#edfbf3] px-3 py-1 text-xs font-bold text-[#0f4d33]">
              Volunteer Portal
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e3d9c7] bg-white px-2.5 py-1 text-xs font-semibold text-[#8e2818] transition-colors hover:bg-[#fdf2f2]"
            >
              <LogOut className="h-3 w-3" /> Sign out
            </button>
          </div>
        </div>

        {/* User Greeting Banner */}
        <div className="mb-6 rounded-2xl border border-[#e3d9c7] bg-gradient-to-r from-[#edfbf3] via-[#fbf9f4] to-[#fef9ed] p-6 text-left">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f4d33] font-serif text-xl font-bold text-white shadow-sm">
              {volunteer.name ? volunteer.name.substring(0, 2).toUpperCase() : "VL"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-bold text-[#1b2d24]">
                  {volunteer.name ? `Welcome, ${volunteer.name}` : "Volunteer Dashboard"}
                </h1>
                {volunteer.user_id && (
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#596a60] border border-[#e3d9c7]">
                    {volunteer.user_id}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#596a60]">
                Manage today's classroom duty, track student performance, and complete checking
                workflows.
              </p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="py-12 text-center text-sm font-medium text-[#596a60]">
            <Clock className="mx-auto mb-2 h-6 w-6 animate-spin text-[#0f4d33]" />
            Loading your dashboard data…
          </div>
        )}

        {error && <p className="auth-message auth-error text-left">{error}</p>}

        {removed && (
          <div className="mb-6 rounded-xl border border-[#f8b4b4] bg-[#fdf2f2] p-4 text-left">
            <p className="text-sm font-semibold text-[#9b1c1c]">
              Account Status: Deactivated by Admin
            </p>
            <p className="mt-1 text-xs text-[#596a60]">
              Your account has been removed. You can submit an access request to Admin 2 for
              reinstatement.
            </p>
            <Link
              to="/volunteer/request-access"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#9b1c1c] px-3.5 py-1.5 text-xs font-bold text-white no-underline"
            >
              Request Access from Admin 2 →
            </Link>
          </div>
        )}

        {!loading && !error && dashboard && (
          <div className="space-y-6 text-left">
            {/* Day Status & Info Bar */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-3.5">
                <div className="text-[0.68rem] font-bold text-[#596a60] uppercase">
                  Today's Date
                </div>
                <div className="mt-1 font-semibold text-[#1b2d24]">{String(dashboard.date)}</div>
              </div>

              <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-3.5">
                <div className="text-[0.68rem] font-bold text-[#596a60] uppercase">
                  School Status
                </div>
                <div className="mt-1 font-bold text-[#0f4d33]">
                  {dashboard.school_status === "REGULAR_CLASS"
                    ? "📚 Regular Class"
                    : dashboard.school_status === "PLAYING_DAY"
                      ? "🏏 Playing Day"
                      : "🏖 School Holiday"}
                </div>
              </div>

              <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-3.5">
                <div className="text-[0.68rem] font-bold text-[#596a60] uppercase">Work Source</div>
                <div className="mt-1 font-semibold text-[#1b2d24]">{dashboard.work_source}</div>
              </div>
            </div>

            {/* Assignment Section */}
            {!assignment ? (
              <div className="rounded-2xl border border-[#e3d9c7] bg-[#fbf9f4] p-8 text-center">
                <BookOpen className="mx-auto mb-3 h-10 w-10 text-[#d4a338]" />
                <h3 className="font-serif text-lg font-bold text-[#1b2d24]">
                  No Duty Assigned for Today
                </h3>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#596a60]">
                  {dashboard.message ||
                    "You are not assigned to a teaching or checking cohort today. If present, you may check for authorized Special Added substitution work."}
                </p>
                <div className="mt-5">
                  <Link
                    to="/volunteer/special-added"
                    className="jaago-btn-gold rounded-xl px-5 py-2.5 text-xs font-bold"
                  >
                    Check for Special Added Work →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e3d9c7] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3d9c7] pb-4">
                  <div>
                    <span className="text-xs font-bold tracking-wider text-[#d4a338] uppercase">
                      Today's Assignment
                    </span>
                    <h3 className="font-serif text-xl font-bold text-[#1b2d24]">
                      {assignment.assigned_class_display || assignment.assigned_class} —{" "}
                      {assignment.task_display || assignment.task}
                    </h3>
                  </div>
                  <span
                    className={`jaago-pill ${
                      workSession?.status === "COMPLETED"
                        ? "jaago-pill-present"
                        : workSession?.status === "IN_PROGRESS"
                          ? "jaago-pill-gold"
                          : "jaago-pill-forest"
                    }`}
                  >
                    {workSession ? workSession.status : "NOT_STARTED"}
                  </span>
                </div>

                {assignment.instruction && (
                  <div className="my-4 rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-3.5 text-xs text-[#596a60]">
                    <strong className="text-[#1b2d24]">Admin Instruction:</strong>{" "}
                    {assignment.instruction}
                  </div>
                )}

                {actionError && <p className="auth-message auth-error my-3">{actionError}</p>}

                {/* Work Session Lifecycle */}
                <div className="mt-6 space-y-3">
                  {(!workSession || workSession.status === "NOT_STARTED") && (
                    <button
                      className="jaago-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-sm"
                      type="button"
                      disabled={actionLoading}
                      onClick={startSession}
                    >
                      <Play className="h-4 w-4" />
                      {actionLoading ? "Starting Session…" : "Start Work Session"}
                    </button>
                  )}

                  {workSession && workSession.status === "IN_PROGRESS" && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0f4d33]">
                        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#0f4d33]" />
                        Work Session Active — Open your task flow below:
                      </div>

                      {assignment.task === "TEACHING" && (
                        <Link
                          to="/volunteer/teaching"
                          className="jaago-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-sm"
                        >
                          <GraduationCap className="h-4 w-4" /> Open Track Progress (Classroom)
                        </Link>
                      )}

                      {assignment.task === "CHECKING" && (
                        <Link
                          to="/volunteer/checking"
                          className="jaago-btn-gold flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-sm"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Open Homework Checking
                        </Link>
                      )}

                      <button
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#9b1c1c] bg-[#fdf2f2] py-2.5 text-xs font-bold text-[#9b1c1c] transition-colors hover:bg-[#fde8e8]"
                        type="button"
                        disabled={actionLoading}
                        onClick={endSession}
                      >
                        <StopCircle className="h-4 w-4" />
                        {actionLoading ? "Ending Session…" : "End Work Session"}
                      </button>
                    </div>
                  )}

                  {workSession && workSession.status === "COMPLETED" && (
                    <div className="rounded-xl border border-[#bcf0da] bg-[#edfbf3] p-4 text-center">
                      <CheckCircle2 className="mx-auto mb-1 h-6 w-6 text-[#0f4d33]" />
                      <p className="text-sm font-bold text-[#0f4d33]">
                        Today's Work Session is Completed!
                      </p>
                      <p className="mt-1 text-xs text-[#596a60]">
                        Thank you for your dedicated teaching service today. Attendance and activity
                        XP have been recorded.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {dashboard.special_added_access && (
              <div className="rounded-xl border border-[#d4a338] bg-[#fef9ed] p-4 text-xs">
                <span className="font-bold text-[#8f6515]">Special Added Coverage:</span> Covering
                for <strong>{dashboard.special_added_access.original_volunteer}</strong> (
                {dashboard.special_added_access.original_volunteer_id})
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
