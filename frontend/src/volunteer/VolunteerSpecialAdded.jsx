import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Sparkles, UserCheck } from "lucide-react";
import JaagoBg from "../admin2/JaagoBg";
import "../signup/signup.css";
import "../auth/auth.css";
import API from "../services/api";

export default function VolunteerSpecialAdded() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selecting, setSelecting] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/teachers/special-added/available-work/");
      setData(response.data);
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to load available work.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const select = async (assignmentId) => {
    setSelecting(assignmentId);
    setError("");
    try {
      await API.post("/teachers/special-added/select-work/", { assignment: assignmentId });
      navigate({ to: "/volunteer/dashboard" });
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to select this work.");
    } finally {
      setSelecting(null);
    }
  };

  return (
    <div className="signup-page jaago-page auth-page">
      <JaagoBg />

      <div className="signup-card auth-card" style={{ maxWidth: 720 }}>
        {/* Navigation Bar */}
        <div className="mb-6 flex items-center justify-between border-b border-[#e3d9c7] pb-4">
          <Link
            to="/volunteer/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4d33] transition-colors hover:text-[#176846]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <div className="flex items-center gap-1.5 rounded-full bg-[#fef9ed] px-3 py-1 text-xs font-bold text-[#8f6515] border border-[#fde68a]">
            <Sparkles className="h-3.5 w-3.5" /> Special Added Substitution
          </div>
        </div>

        {/* Header */}
        <div className="signup-header text-left">
          <h1 className="font-serif text-2xl font-bold text-[#1b2d24]">Special Added Duty</h1>
          <p className="text-xs text-[#596a60]">
            Cover classroom duties for absent volunteers and earn recognized teaching XP.
          </p>
        </div>

        {loading && (
          <div className="py-12 text-center text-sm font-medium text-[#596a60]">
            <Clock className="mx-auto mb-2 h-6 w-6 animate-spin text-[#0f4d33]" />
            Checking available duties…
          </div>
        )}

        {error && <p className="auth-message auth-error text-left">{error}</p>}
        {!loading && data?.message && <p className="auth-message text-left">{data.message}</p>}

        {!loading && data?.selected && (
          <div className="rounded-2xl border border-[#bcf0da] bg-[#edfbf3] p-6 text-left">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0f4d33]">
              <CheckCircle2 className="h-4 w-4" /> Currently Covering Duty
            </div>
            <div className="mt-3 space-y-1.5 text-xs text-[#596a60]">
              <p>
                <strong>Assigned Class:</strong> {data.work.class}
              </p>
              <p>
                <strong>Task Type:</strong> {data.work.task}
              </p>
              <p>
                <strong>Covering For:</strong> {data.work.original_volunteer?.name} (
                {data.work.original_volunteer?.user_id})
              </p>
              <p>
                <strong>Admin Instruction:</strong>{" "}
                {data.work.instruction || "Standard classroom lesson"}
              </p>
            </div>
          </div>
        )}

        {!loading && data?.eligible && !data?.selected && (
          <div className="space-y-4 text-left">
            {(data.available_work || []).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#e3d9c7] bg-[#fbf9f4] p-5 transition-all hover:border-[#0f4d33]/50 hover:shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3d9c7] pb-3">
                  <div>
                    <h4 className="font-serif text-lg font-bold text-[#1b2d24]">
                      {item.class} — {item.task}
                    </h4>
                    <p className="text-xs text-[#596a60]">
                      Originally assigned to: <strong>{item.original_volunteer?.name}</strong> (
                      {item.original_volunteer?.user_id})
                    </p>
                  </div>
                  <span className="jaago-pill jaago-pill-gold">Open Coverage</span>
                </div>

                {item.instruction && (
                  <p className="my-3 rounded-lg bg-white p-3 text-xs text-[#596a60] border border-[#e3d9c7]">
                    <strong className="text-[#1b2d24]">Instruction:</strong> {item.instruction}
                  </p>
                )}

                <div className="mt-4 flex justify-end">
                  <button
                    className="jaago-btn-primary rounded-xl px-5 py-2.5 text-xs font-bold shadow-xs"
                    type="button"
                    disabled={selecting === item.id}
                    onClick={() => select(item.id)}
                  >
                    {selecting === item.id ? "Confirming Duty…" : "Take This Duty"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading &&
          (!data?.available_work || data.available_work.length === 0) &&
          !data?.selected && (
            <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-8 text-center text-xs text-[#596a60]">
              <BookOpen className="mx-auto mb-2 h-8 w-8 text-[#d4a338]" />
              No special added duties are currently open for substitution today.
            </div>
          )}
      </div>
    </div>
  );
}
