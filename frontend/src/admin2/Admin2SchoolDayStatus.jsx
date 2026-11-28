import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Calendar, CheckCircle2, Clock, Info, Mail, ShieldAlert } from "lucide-react";
import { Badge, PageHead } from "./Admin2Layout";
import API from "../services/api";

export default function Admin2SchoolDayStatus() {
  const [activeScope, setActiveScope] = useState("tomorrow");
  const [mode, setMode] = useState("REGULAR_CLASS");
  const [current, setCurrent] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [holidaysLoaded, setHolidaysLoaded] = useState(false);
  const [holidayError, setHolidayError] = useState("");
  const [saved, setSaved] = useState(false);
  const [unchangedMessage, setUnchangedMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailResult, setEmailResult] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Synchronous submission lock to prevent rapid repeated POST submissions
  const isSubmittingRef = useRef(false);

  // Load daily status for current activeScope and holiday records independently
  useEffect(() => {
    let isCancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");
      setSaved(false);
      setUnchangedMessage("");
      setEmailResult(null);
      setHolidayError("");
      setHolidaysLoaded(false);

      // 1. Primary essential daily-status request
      try {
        const statusRes = await API.get(`/admin2/daily-status/?scope=${activeScope}`);
        if (isCancelled) return;

        setCurrent(statusRes.data);
        if (statusRes.data?.status) {
          setMode(statusRes.data.status);
        } else {
          setMode("REGULAR_CLASS");
        }
      } catch (err) {
        if (isCancelled) return;
        setError(err?.response?.data?.detail || `Unable to load ${activeScope}'s school status.`);
        setLoading(false);
        return; // Halt if primary daily-status failed
      }

      if (isCancelled) return;
      setLoading(false);

      // 2. Independent holiday calendar cross-reference request
      try {
        const holidaysRes = await API.get("/admin2/holidays/");
        if (isCancelled) return;
        setHolidays(holidaysRes.data?.holidays || []);
        setHolidaysLoaded(true);
      } catch (err) {
        if (isCancelled) return;
        setHolidaysLoaded(false);
        setHolidayError(
          "Holiday Calendar cross-reference data could not be loaded. Daily operating status management remains available.",
        );
      }
    };

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [activeScope]);

  const handleScopeChange = (newScope) => {
    // Prevent switching scope while saving or while the confirmation modal is open
    if (showConfirmModal || saving) return;
    if (newScope !== activeScope) {
      setActiveScope(newScope);
      setUnchangedMessage("");
    }
  };

  // Target date string from server
  const targetDateStr = current?.date ? String(current.date) : "";
  const isHolidayPending = !holidaysLoaded && !holidayError;
  const matchedHoliday = holidaysLoaded ? holidays.find((h) => h.date === targetDateStr) : null;
  const isHolidayActiveInCalendar = Boolean(matchedHoliday && matchedHoliday.is_active);

  const getStatusLabel = (s) => {
    if (s === "REGULAR_CLASS") return "Regular Class";
    if (s === "PLAYING_DAY") return "Playing Day";
    if (s === "HOLIDAY") return "School Holiday";
    return s || "Unknown";
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || saving || loading) return;
    setSaved(false);
    setError("");
    setEmailResult(null);
    setUnchangedMessage("");

    // 1. Prevent duplicate submission if selected mode is identical to currently saved status
    if (mode === current?.status) {
      setShowConfirmModal(false);
      const label = getStatusLabel(mode);
      setUnchangedMessage(
        `${label} is already saved as the operating status for ${activeScope} (${targetDateStr}). No changes were submitted and no notification emails were dispatched.`,
      );
      return;
    }

    // 2. If changing to Playing Day or Holiday, prompt for confirmation first
    if (mode === "PLAYING_DAY" || mode === "HOLIDAY") {
      setShowConfirmModal(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    // No-op protection check before starting network request
    if (mode === current?.status) {
      setShowConfirmModal(false);
      const label = getStatusLabel(mode);
      setUnchangedMessage(
        `${label} is already saved as the operating status for ${activeScope} (${targetDateStr}). No changes were submitted and no notification emails were dispatched.`,
      );
      return;
    }

    // Acquire synchronous lock before starting the POST request
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    setShowConfirmModal(false);
    setSaving(true);
    setError("");
    try {
      const response = await API.post("/admin2/daily-status/", {
        status: mode,
        scope: activeScope,
      });

      setCurrent(response.data);
      setSaved(true);
      if (response.data.playing_day_email_result) {
        setEmailResult(response.data.playing_day_email_result);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || `Unable to save ${activeScope}'s status.`);
    } finally {
      // Release synchronous lock in finally block
      isSubmittingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <PageHead
        title="School Day Status & Planning"
        subtitle="Manage daily operating modes for today and tomorrow"
      />

      {/* Scope Navigation Tabs (Today vs Tomorrow) */}
      <div className="a2-scope-nav" role="tablist" aria-label="Day status scope">
        <button
          type="button"
          role="tab"
          aria-selected={activeScope === "today"}
          className={`a2-scope-btn ${activeScope === "today" ? "active" : ""}`}
          onClick={() => handleScopeChange("today")}
          disabled={showConfirmModal || saving}
        >
          <Clock size={16} /> Today's Status
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeScope === "tomorrow"}
          className={`a2-scope-btn ${activeScope === "tomorrow" ? "active" : ""}`}
          onClick={() => handleScopeChange("tomorrow")}
          disabled={showConfirmModal || saving}
        >
          <Calendar size={16} /> Tomorrow's Planning
        </button>
      </div>

      <form className="a2-panel" onSubmit={handleSubmit}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>
              {activeScope === "today" ? "Today's Operating Status" : "Tomorrow's Operating Planning"}
            </h3>
            <p style={{ margin: "4px 0 0", color: "var(--a2-muted)", fontSize: "14px" }}>
              Target Date: <strong>{targetDateStr || "Loading…"}</strong> ({activeScope})
            </p>
          </div>

          {current?.status && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, color: "var(--a2-muted)" }}>Current Saved Mode:</span>
              <Badge tone={current.status === "REGULAR_CLASS" ? "green" : current.status === "PLAYING_DAY" ? "gold" : "red"}>
                {getStatusLabel(current.status)}
              </Badge>
            </div>
          )}
        </div>

        {loading && <p>Loading operating status…</p>}
        {error && <p className="a2-note" style={{ color: "var(--a2-red)" }}>{error}</p>}

        {!loading && (
          <>
            {/* Non-blocking Warning if Holiday Calendar failed to load */}
            {holidayError && (
              <div className="a2-cross-ref-alert info-note" role="status">
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#8f6515]" aria-hidden="true" />
                <div>
                  <strong>Holiday Cross-Reference Notice:</strong>
                  <p style={{ margin: "4px 0 0", fontSize: "12.5px" }}>
                    {holidayError}
                  </p>
                </div>
              </div>
            )}

            {/* Cross-reference with School Holiday Calendar (when successfully loaded) */}
            {holidaysLoaded && matchedHoliday && (
              <div
                className={`a2-cross-ref-alert ${matchedHoliday.is_active ? "active-holiday" : "inactive-holiday"}`}
                role="status"
              >
                {matchedHoliday.is_active ? (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-[#8f6515]" aria-hidden="true" />
                ) : (
                  <Info className="h-5 w-5 shrink-0 text-[#991b1b]" aria-hidden="true" />
                )}
                <div>
                  <strong>
                    {matchedHoliday.is_active
                      ? `Official Holiday Record: "${matchedHoliday.name}" is scheduled in the Holiday Calendar.`
                      : `Inactive Holiday Record: "${matchedHoliday.name}" exists in the Holiday Calendar, but is currently inactive.`}
                  </strong>
                  <p style={{ margin: "4px 0 0", fontSize: "12.5px" }}>
                    {matchedHoliday.is_active
                      ? "An active record exists in attendance.Holiday for this date. Admin 1 attendance session lockout is enforced by that Holiday record, even if DailySchoolStatus is set to Regular Class or Playing Day."
                      : "This date is currently marked inactive in the Holiday Calendar. If regular classes are running, select Regular Class or Playing Day below."}
                  </p>
                </div>
              </div>
            )}

            {/* Note when selecting Holiday without a matching Holiday Record */}
            {holidaysLoaded && !matchedHoliday && mode === "HOLIDAY" && (
              <div className="a2-cross-ref-alert info-note">
                <Info className="h-5 w-5 shrink-0 text-[#0f4d33]" aria-hidden="true" />
                <div>
                  <strong>Backend Record Notice:</strong>
                  <p style={{ margin: "4px 0 0", fontSize: "12.5px" }}>
                    DailySchoolStatus and attendance.Holiday records are stored separately in the backend. Setting DailySchoolStatus to Holiday sets the operational mode for {activeScope}{activeScope === "tomorrow" ? " (blocking tomorrow's volunteer duty allocations)" : ""}, but does not create an entry in attendance.Holiday or independently lock out Admin 1 attendance sessions without an active Holiday record.
                  </p>
                </div>
              </div>
            )}

            {/* Status Radio Selection */}
            <div className="a2-field full" style={{ marginTop: 20 }}>
              <span className="a2-label">Select Operating Mode for {activeScope}</span>
              <div className="a2-radio-row">
                {[
                  ["REGULAR_CLASS", "Regular Class", "Standard teaching and homework checking"],
                  ["PLAYING_DAY", "Playing Day", "Sports, activities and volunteer notifications"],
                  ["HOLIDAY", "School Holiday", "School closed and operations paused"],
                ].map(([value, label, desc]) => (
                  <label
                    className={`a2-radio ${mode === value ? "active" : ""}`}
                    key={value}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      padding: "14px 18px",
                      flex: "1 1 200px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
                      <input
                        type="radio"
                        name="mode"
                        value={value}
                        checked={mode === value}
                        disabled={showConfirmModal || saving}
                        onChange={() => {
                          setMode(value);
                          setSaved(false);
                          setUnchangedMessage("");
                        }}
                      />
                      <span style={{ fontWeight: 800 }}>{label}</span>
                    </div>
                    <span style={{ fontSize: "12px", color: "var(--a2-muted)", marginTop: 6, marginLeft: 24 }}>
                      {desc}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Precise Operational Rules for Today vs Tomorrow */}
            <div className="a2-status-explainer">
              {mode === "REGULAR_CLASS" && (
                <>
                  <h4>
                    <CheckCircle2 size={16} className="text-[#0f4d33]" /> Regular Class Operational Rules ({activeScope === "today" ? "Today" : "Tomorrow"})
                  </h4>
                  <ul>
                    <li>
                      <strong>Classroom Sessions:</strong> Standard volunteer teaching and homework checking workflows are active.
                    </li>
                    <li>
                      <strong>{activeScope === "tomorrow" ? "Tomorrow's Duty Allocations:" : "Today's Work Sessions:"}</strong>{" "}
                      {activeScope === "tomorrow"
                        ? "Admin 2 is permitted to allocate volunteer duty assignments for tomorrow (backend requires tomorrow's DailySchoolStatus to be Regular Class)."
                        : "Assigned volunteers can launch classroom work sessions and record student progress."}
                    </li>
                    <li>
                      <strong>Attendance Sessions:</strong>{" "}
                      {isHolidayPending
                        ? "Holiday Calendar verification is currently pending. If an active holiday record exists for this date, it will block Admin 1 attendance sessions regardless of the Regular Class selection."
                        : holidayError
                        ? "Holiday Calendar cross-reference data could not be verified. Note that if an active record exists in attendance.Holiday, it will block Admin 1 attendance sessions regardless of the DailySchoolStatus selection."
                        : isHolidayActiveInCalendar
                        ? "Although Regular Class is selected in DailySchoolStatus, an active record exists for this date in the Holiday Calendar. That active attendance.Holiday record blocks Admin 1 attendance sessions regardless of the DailySchoolStatus selection."
                        : "Admin 1 can conduct the timed 10-minute student and volunteer attendance session."}
                    </li>
                  </ul>
                </>
              )}

              {mode === "PLAYING_DAY" && (
                <>
                  <h4>
                    <Info size={16} className="text-[#8f6515]" /> Playing Day Operational Rules ({activeScope === "today" ? "Today" : "Tomorrow"})
                  </h4>
                  <ul>
                    <li>
                      <strong>Sports & Activities:</strong> Designated for physical education, student games, and recreational activities.
                    </li>
                    <li>
                      <strong>Volunteer Notification Emails:</strong> When saving Playing Day, the backend automatically dispatches notification emails to all active registered volunteers.
                    </li>
                    <li>
                      <strong>{activeScope === "tomorrow" ? "Tomorrow's Duty Allocations:" : "Today's Work Sessions:"}</strong>{" "}
                      {activeScope === "tomorrow"
                        ? "Volunteer duty allocations for tomorrow cannot be created (backend blocks assignment creation when tomorrow's status is not Regular Class)."
                        : "Regular classroom teaching and homework checking work sessions are paused."}
                    </li>
                    <li>
                      <strong>Attendance Policy:</strong>{" "}
                      {isHolidayPending
                        ? "Holiday Calendar verification is currently pending. Student and volunteer attendance is permitted on Playing Day unless an active Holiday Calendar record exists for this date, which would block Admin 1 attendance sessions."
                        : holidayError
                        ? "Holiday Calendar cross-reference data could not be verified. Note that if an active record exists in attendance.Holiday, it will block Admin 1 attendance sessions regardless of the DailySchoolStatus selection."
                        : isHolidayActiveInCalendar
                        ? "While Playing Day normally permits student and volunteer attendance, an active record exists for this date in the Holiday Calendar. That active attendance.Holiday record blocks Admin 1 attendance sessions regardless of the Playing Day selection."
                        : "Student attendance is permitted. Active registered volunteers are automatically placed into the attendance list and are eligible for attendance (+10 XP)."}
                    </li>
                  </ul>
                </>
              )}

              {mode === "HOLIDAY" && (
                <>
                  <h4>
                    <AlertTriangle size={16} className="text-[#991b1b]" /> School Holiday Operational Rules ({activeScope === "today" ? "Today" : "Tomorrow"})
                  </h4>
                  <ul>
                    <li>
                      <strong>Operational Status:</strong> School is designated as closed for {activeScope}.
                    </li>
                    <li>
                      <strong>{activeScope === "tomorrow" ? "Tomorrow's Duty Allocations:" : "Today's Work Sessions:"}</strong>{" "}
                      {activeScope === "tomorrow"
                        ? "Volunteer duty allocations for tomorrow cannot be created (backend requires tomorrow's DailySchoolStatus to be Regular Class to assign volunteers)."
                        : "Regular classroom teaching and homework checking work sessions are paused."}
                    </li>
                    <li>
                      <strong>Attendance Guard Notice:</strong>{" "}
                      {isHolidayPending
                        ? "Holiday Calendar verification is currently pending. Setting DailySchoolStatus to Holiday establishes the operational status in DailySchoolStatus. Admin 1 attendance lockout is governed separately by active records in attendance.Holiday."
                        : holidayError
                        ? "Setting DailySchoolStatus to Holiday establishes the operational status in DailySchoolStatus. Attendance session lockout is enforced separately by active records in attendance.Holiday."
                        : isHolidayActiveInCalendar
                        ? "Attendance sessions are blocked by the active Holiday Calendar record (attendance.Holiday)."
                        : "Setting DailySchoolStatus to Holiday establishes the operational status in DailySchoolStatus, but Admin 1 attendance lockout is governed separately by active records in the School Holiday Calendar (attendance.Holiday). To ensure Admin 1 attendance is locked out, also add or activate an entry in the Holiday Calendar."}
                    </li>
                    <li>
                      <strong>Management Access:</strong> Admin 2 management suite (students, volunteers, cautions, reports) remains fully accessible.
                    </li>
                  </ul>
                </>
              )}
            </div>

            {/* Save Action & Feedback */}
            <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <button className="a2-button" type="submit" disabled={showConfirmModal || saving}>
                {saving ? "Saving…" : `Save Status for ${activeScope === "today" ? "Today" : "Tomorrow"}`}
              </button>

              {saved && (
                <span className="a2-success" role="status">
                  Operating status saved successfully.
                </span>
              )}
            </div>

            {/* Informational Notice when Selected Status is Already Saved */}
            {unchangedMessage && (
              <div className="a2-cross-ref-alert info-note" style={{ marginTop: 14 }} role="status">
                <Info className="h-5 w-5 shrink-0 text-[#0f4d33]" aria-hidden="true" />
                <div>
                  <strong>Status Already Active:</strong>
                  <p style={{ margin: "4px 0 0", fontSize: "13px" }}>{unchangedMessage}</p>
                </div>
              </div>
            )}

            {/* Playing Day Email Dispatch Feedback */}
            {emailResult && (
              <div
                className="a2-cross-ref-alert info-note"
                style={{ marginTop: 16 }}
                role="status"
              >
                <Mail className="h-5 w-5 shrink-0 text-[#0f4d33]" aria-hidden="true" />
                <div>
                  <strong>Playing Day Volunteer Notifications Dispatched:</strong>
                  <p style={{ margin: "4px 0 0", fontSize: "13px" }}>
                    Sent: <strong>{emailResult.sent ?? emailResult.sent_count ?? 0}</strong> volunteer emails successfully
                    {emailResult.failed ? `, ${emailResult.failed} failed` : ""}.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </form>

      {/* Confirmation Modal before Dispatching/Changing Status */}
      {showConfirmModal && (
        <div className="a2-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="a2-modal-dialog">
            <h3 id="modal-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {mode === "PLAYING_DAY" ? (
                <>
                  <Mail className="text-[#8f6515]" /> Confirm Playing Day Activation
                </>
              ) : (
                <>
                  <ShieldAlert className="text-[#991b1b]" /> Confirm School Holiday Status
                </>
              )}
            </h3>

            {mode === "PLAYING_DAY" ? (
              <p>
                Setting <strong>{activeScope} ({targetDateStr})</strong> to <strong>PLAYING DAY</strong> will automatically trigger the server to dispatch email notifications to all active registered volunteers. Regular classroom teaching assignments will be paused{activeScope === "tomorrow" ? " and duty allocations for tomorrow will be blocked" : ""}, while student attendance remains open unless blocked by a Holiday Calendar record. Do you want to proceed?
              </p>
            ) : (
              <p>
                Setting <strong>{activeScope} ({targetDateStr})</strong> to <strong>HOLIDAY</strong> sets the operational mode in DailySchoolStatus{activeScope === "tomorrow" ? " and prevents volunteer duty allocations for tomorrow" : ""}. Please note that Admin 1 attendance lockout is guarded separately by active records in the School Holiday Calendar. Do you want to proceed?
              </p>
            )}

            <div className="a2-modal-actions">
              <button
                type="button"
                className="a2-button secondary"
                onClick={() => setShowConfirmModal(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`a2-button ${mode === "HOLIDAY" ? "danger" : ""}`}
                onClick={executeSave}
                disabled={saving}
              >
                {saving
                  ? "Saving…"
                  : mode === "PLAYING_DAY"
                  ? "Confirm & Dispatch Emails"
                  : "Confirm & Save Holiday"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
