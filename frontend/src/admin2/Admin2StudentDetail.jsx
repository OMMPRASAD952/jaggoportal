import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { Badge, PageHead } from "./Admin2Layout";
import API from "../services/api";

const RAW_GROUP_TO_LABEL = {
  ClassA: "Group A",
  ClassB: "Group B",
  ClassC: "Group C",
  ClassD: "Group D",
  ClassE: "Group E",
};

const CLASS_TO_GROUP_LABEL = {
  LKG: "Group A",
  UKG: "Group A",
  "1": "Group B",
  "2": "Group B",
  "3": "Group B",
  "4": "Group C",
  "5": "Group C",
  "6": "Group C",
  "7": "Group D",
  "8": "Group D",
  "9": "Group E",
  "10": "Group E",
};

const formatStudentGroup = (group, studentClass) => {
  if (group && RAW_GROUP_TO_LABEL[group]) return RAW_GROUP_TO_LABEL[group];
  if (group && typeof group === "string" && group.startsWith("Group ")) return group;
  const normalizedClass = String(studentClass || "").replace(/^Class\s*/i, "").trim();
  if (CLASS_TO_GROUP_LABEL[normalizedClass]) return CLASS_TO_GROUP_LABEL[normalizedClass];
  return group || "—";
};

const formatTransactionDate = (dateStr) => {
  if (!dateStr) return "—";
  const str = String(dateStr);
  if (str.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(str)) {
    const datePart = str.slice(0, 10);
    const timeMatch = str.match(/T(\d{2}:\d{2})/);
    return timeMatch ? `${datePart} ${timeMatch[1]}` : datePart;
  }
  return str;
};

const formatSource = (source) => {
  if (!source) return "—";
  const str = String(source);
  if (str === "HOMEWORK_COMPLETED") return "Homework Completed";
  return str
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const getHomeworkId = (homework) => {
  if (homework === null || homework === undefined || homework === "") return null;
  if (typeof homework === "object") {
    const val = homework.id ?? homework.homework_id ?? homework.pk ?? null;
    return val !== null && val !== undefined && val !== "" ? String(val) : null;
  }
  const str = String(homework).trim();
  if (!str || str === "[object Object]" || str === "null" || str === "undefined") {
    return null;
  }
  return str;
};

const safeTotalXp = (val) => {
  if (val === null || val === undefined || val === "") return 0;
  const num = Number(val);
  return isNaN(num) ? 0 : num;
};

const safeTransactionCount = (xpData) => {
  if (!xpData) return 0;
  if (
    xpData.transaction_count !== null &&
    xpData.transaction_count !== undefined &&
    xpData.transaction_count !== ""
  ) {
    const num = Number(xpData.transaction_count);
    if (!isNaN(num)) return num;
  }
  if (Array.isArray(xpData.transactions)) {
    return xpData.transactions.length;
  }
  return 0;
};

const formatPoints = (points) => {
  if (points === null || points === undefined || points === "") return "0 XP";
  const num = Number(points);
  if (isNaN(num)) return "0 XP";
  if (num > 0) return `+${num} XP`;
  if (num < 0) return `${num} XP`;
  return "0 XP";
};

const getPointsColor = (points) => {
  if (points === null || points === undefined || points === "") return "inherit";
  const num = Number(points);
  if (isNaN(num) || num === 0) return "inherit";
  return num > 0 ? "var(--a2-green, #166534)" : "var(--a2-red, #991b1b)";
};

export default function Admin2StudentDetail() {
  const { rollNo: id } = useParams({ strict: false });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Student removal state
  const [removeReason, setRemoveReason] = useState("");
  const [removeNotice, setRemoveNotice] = useState("");
  const [removeLoading, setRemoveLoading] = useState(false);

  // Independent XP History state
  const [xpData, setXpData] = useState(null);
  const [xpLoading, setXpLoading] = useState(true);
  const [xpError, setXpError] = useState("");

  // Request sequence token to prevent race conditions across concurrent / retry requests
  const requestSeqRef = useRef(0);

  const fetchXpHistory = useCallback(async (targetId) => {
    if (!targetId) {
      setXpLoading(false);
      return;
    }
    const token = ++requestSeqRef.current;
    setXpLoading(true);
    setXpError("");

    try {
      const response = await API.get(`/students/${targetId}/xp/`);
      if (requestSeqRef.current === token) {
        setXpData(response.data);
      }
    } catch (err) {
      if (requestSeqRef.current === token) {
        setXpError(
          err?.response?.data?.detail ||
            err?.response?.data?.error ||
            "Unable to load student XP history.",
        );
      }
    } finally {
      if (requestSeqRef.current === token) {
        setXpLoading(false);
      }
    }
  }, []);

  // Fetch XP history independently whenever id changes; invalidate outstanding on change/unmount
  useEffect(() => {
    requestSeqRef.current += 1;
    setXpData(null);
    fetchXpHistory(id);

    return () => {
      requestSeqRef.current += 1;
    };
  }, [id, fetchXpHistory]);

  const handleRetryXp = () => {
    fetchXpHistory(id);
  };

  const fetchStudentHistory = useCallback(async (targetId) => {
    if (!targetId) return;
    setLoading(true);
    setError("");
    try {
      const response = await API.get(`/students/${targetId}/14-day-history/`);
      setData(response.data);
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to load this student's record.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudentHistory(id);
  }, [id, fetchStudentHistory]);

  const handleRemoveStudent = async (e) => {
    e.preventDefault();
    if (!removeReason.trim()) {
      setRemoveNotice("Please enter a removal reason.");
      return;
    }
    setRemoveNotice("");
    setRemoveLoading(true);
    try {
      await API.post(`/admin2/students/${id}/remove/`, {
        reason: removeReason.trim(),
      });
      setRemoveNotice("Student removed successfully.");
      setRemoveReason("");
      fetchStudentHistory(id);
    } catch (err) {
      setRemoveNotice(
        err?.response?.data?.detail || "Unable to remove student."
      );
    } finally {
      setRemoveLoading(false);
    }
  };

  if (loading) return <p>Loading…</p>;
  if (error || !data) return <p className="a2-note">{error || "Student not found."}</p>;

  const { student, period, records } = data;

  const presentDays = records.filter((r) => r.attendance_status === "PRESENT").length;
  const absentDays = records.filter((r) => r.attendance_status === "ABSENT").length;
  const totalXp = records.reduce((sum, r) => sum + (r.total_xp_earned || 0), 0);
  const homeworkCompleted = records.reduce((sum, r) => sum + (r.homework_completed || 0), 0);
  const homeworkPending = records.reduce((sum, r) => sum + (r.homework_pending || 0), 0);
  const attendancePct =
    presentDays + absentDays > 0 ? Math.round((presentDays / (presentDays + absentDays)) * 100) : 0;

  const attendanceTone = (status) => {
    if (status === "PRESENT") return "green";
    if (status === "ABSENT") return "red";
    if (status === "HOLIDAY") return "gold";
    return "";
  };

  return (
    <>
      <PageHead title={student.name} subtitle={`Roll No ${student.roll_no}`}>
        <Link className="a2-button secondary" to="/admin2/students">
          Back to Students
        </Link>
      </PageHead>

      <section className="a2-panel a2-profile">
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <h2>Student Profile</h2>
            <Badge tone={student.status === "REMOVED" ? "red" : "green"}>
              {student.status || "ACTIVE"}
            </Badge>
          </div>
          <div className="a2-meta">
            <span>
              <strong>Name:</strong> {student.name}
            </span>
            <span>
              <strong>Roll No:</strong> {student.roll_no}
            </span>
            <span>
              <strong>Class:</strong> {student.student_class}
            </span>
            <span>
              <strong>Group:</strong> {formatStudentGroup(student.group, student.student_class)}
            </span>
            <span>
              <strong>School:</strong> {student.school_name}
            </span>
          </div>
          {student.status === "REMOVED" && (
            <div className="a2-note" style={{ marginTop: 12, borderLeft: "3px solid var(--a2-red, #dc2626)" }}>
              <strong>Removed Student Record:</strong> Removed on{" "}
              {student.removed_at ? String(student.removed_at).slice(0, 10) : "—"}
              {student.removal_reason ? ` — Reason: "${student.removal_reason}"` : ""}
              {student.removed_by ? ` (by ${student.removed_by})` : ""}.
              All historical records, attendance, and XP remain preserved.
            </div>
          )}
        </div>
      </section>

      <section className="a2-grid a2-detail-grid">
        <article className="a2-card">
          <span className="a2-label">Attendance</span>
          <strong className="a2-stat">{attendancePct}%</strong>
          <small>
            {presentDays} present · {absentDays} absent ({period.days} days)
          </small>
        </article>
        <article className="a2-card violet">
          <span className="a2-label">XP earned (14 days)</span>
          <strong className="a2-stat">{totalXp} XP</strong>
        </article>
        <article className="a2-card gold">
          <span className="a2-label">Homework</span>
          <strong className="a2-stat">{homeworkCompleted + homeworkPending}</strong>
          <small>
            {homeworkCompleted} completed · {homeworkPending} pending
          </small>
        </article>
      </section>

      <section className="a2-panel">
        <h3>
          Daily Record — {period.start_date} to {period.end_date}
        </h3>
        <div className="a2-table-wrap">
          <table className="a2-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Attendance</th>
                <th>Homework</th>
                <th>XP</th>
              </tr>
            </thead>
            <tbody>
              {records.map((row) => (
                <tr key={row.date}>
                  <td>
                    {row.date}
                    {row.is_today ? " (today)" : ""}
                  </td>
                  <td>{row.day}</td>
                  <td>
                    <Badge tone={attendanceTone(row.attendance_status)}>
                      {row.attendance_status}
                    </Badge>
                  </td>
                  <td>
                    {row.homework_total
                      ? `${row.homework_completed}/${row.homework_total} done`
                      : "—"}
                  </td>
                  <td>{row.total_xp_earned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete Student XP History Section */}
      <section className="a2-panel" style={{ marginTop: 24 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ margin: 0 }}>Complete XP History</h3>
            <p style={{ margin: "4px 0 0", color: "var(--a2-muted)", fontSize: "14px" }}>
              Lifetime XP ledger and transaction history
            </p>
          </div>

          {xpLoading && (
            <span style={{ fontSize: "13px", color: "var(--a2-muted)" }}>
              Loading XP history…
            </span>
          )}
        </div>

        {xpLoading && !xpData && !xpError && <p>Loading XP records…</p>}

        {xpError && (
          <div
            className="a2-note"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <span>{xpError}</span>
            <button
              type="button"
              className="a2-button secondary"
              onClick={handleRetryXp}
              style={{ padding: "4px 12px", fontSize: "13px" }}
              disabled={xpLoading}
            >
              {xpLoading ? "Retrying…" : "Retry"}
            </button>
          </div>
        )}

        {xpData && (
          <>
            <div
              className="a2-grid"
              style={{
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <article className="a2-card violet">
                <span className="a2-label">Total Lifetime XP</span>
                <strong
                  className="a2-stat"
                  style={{ display: "block", fontSize: "32px", margin: "7px 0 2px" }}
                >
                  {safeTotalXp(xpData.total_xp)} XP
                </strong>
                <small style={{ color: "var(--a2-muted)", fontSize: "12px", fontWeight: 600 }}>
                  Cumulative all-time earned XP
                </small>
              </article>

              <article className="a2-card">
                <span className="a2-label">Total Transactions</span>
                <strong
                  className="a2-stat"
                  style={{ display: "block", fontSize: "32px", margin: "7px 0 2px" }}
                >
                  {safeTransactionCount(xpData)}
                </strong>
                <small style={{ color: "var(--a2-muted)", fontSize: "12px", fontWeight: 600 }}>
                  Recorded XP events
                </small>
              </article>
            </div>

            {!xpData.transactions || xpData.transactions.length === 0 ? (
              <p className="a2-empty">No XP transactions recorded for this student.</p>
            ) : (
              <div className="a2-table-wrap">
                <table className="a2-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Source</th>
                      <th>Reason</th>
                      <th>Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {xpData.transactions.map((tx, idx) => {
                      const hwId = getHomeworkId(tx.homework);
                      return (
                        <tr key={tx.id ?? `tx-${idx}`}>
                          <td>{formatTransactionDate(tx.created_at)}</td>
                          <td>
                            <Badge tone="violet">{formatSource(tx.source)}</Badge>
                          </td>
                          <td>
                            {tx.reason ? String(tx.reason) : "—"}
                            {hwId ? (
                              <span
                                style={{
                                  color: "var(--a2-muted)",
                                  fontSize: "12px",
                                  marginLeft: 6,
                                }}
                              >
                                (Homework #{hwId})
                              </span>
                            ) : null}
                          </td>
                          <td>
                            <strong style={{ color: getPointsColor(tx.points) }}>
                              {formatPoints(tx.points)}
                            </strong>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Student Removal / Management Section */}
      <section className="a2-panel" style={{ marginTop: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>Student Removal & Status</h3>
          <p style={{ margin: "4px 0 0", color: "var(--a2-muted)", fontSize: "14px" }}>
            Remove this student from active attendance and operations. All historical data, homework, and XP are permanently preserved.
          </p>
        </div>

        {student.status === "REMOVED" ? (
          <div className="a2-note" style={{ borderLeft: "3px solid var(--a2-red, #dc2626)" }}>
            <p style={{ margin: 0 }}>
              <strong>Status: REMOVED</strong> — This student was removed from active roster on{" "}
              {student.removed_at ? String(student.removed_at).slice(0, 10) : "—"}.
            </p>
            {student.removal_reason && (
              <p style={{ margin: "6px 0 0" }}>
                <strong>Reason:</strong> {student.removal_reason}
              </p>
            )}
            <p style={{ margin: "6px 0 0", color: "var(--a2-muted)", fontSize: "13px" }}>
              The student's attendance records, XP history, and roll number remain fully intact and cannot be re-registered without Admin 2 approval.
            </p>
          </div>
        ) : (
          <form className="a2-form-grid" onSubmit={handleRemoveStudent}>
            <div className="a2-field full">
              <label htmlFor="remove-student-reason">Removal reason (required)</label>
              <input
                id="remove-student-reason"
                value={removeReason}
                onChange={(e) => setRemoveReason(e.target.value)}
                placeholder="Reason for removing this student"
                required
              />
            </div>
            <div>
              <button
                className="a2-button danger"
                type="submit"
                disabled={removeLoading || !removeReason.trim()}
              >
                {removeLoading ? "Removing…" : "Remove Student"}
              </button>
              {removeNotice && (
                <span className="a2-success" role="status" style={{ marginLeft: 12 }}>
                  {removeNotice}
                </span>
              )}
            </div>
          </form>
        )}
      </section>
    </>
  );
}
