import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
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

const GROUP_OPTIONS = ["Group A", "Group B", "Group C", "Group D", "Group E"];

const getStudentGroup = (s) => {
  if (!s) return "—";
  if (s.group && RAW_GROUP_TO_LABEL[s.group]) {
    return RAW_GROUP_TO_LABEL[s.group];
  }
  if (s.group && typeof s.group === "string" && s.group.startsWith("Group ")) {
    return s.group;
  }
  const normalizedClass = String(s.student_class || "").replace(/^Class\s*/i, "").trim();
  if (CLASS_TO_GROUP_LABEL[normalizedClass]) {
    return CLASS_TO_GROUP_LABEL[normalizedClass];
  }
  return s.group || "—";
};

export default function Admin2Students() {
  const [activeTab, setActiveTab] = useState("students");

  // Students list state
  const [search, setSearch] = useState("");
  const [className, setClassName] = useState("All");
  const [groupFilter, setGroupFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [presentOnly, setPresentOnly] = useState(false);
  const [students, setStudents] = useState([]);
  const [presentIds, setPresentIds] = useState(null);
  const [presentDate, setPresentDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [presentLoading, setPresentLoading] = useState(false);
  const [error, setError] = useState("");

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewStatusFilter, setReviewStatusFilter] = useState("PENDING");
  const [activeActionId, setActiveActionId] = useState(null);
  const [decisionReason, setDecisionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionNotice, setActionNotice] = useState("");

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/admin2/students/total/");
      setStudents(response.data.students || []);
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      setReviewsLoading(true);
      setReviewsError("");
      const response = await API.get("/admin2/student-reviews/");
      setReviews(response.data.reviews || []);
    } catch (err) {
      setReviewsError(err?.response?.data?.detail || "Unable to load registration reviews.");
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
    fetchReviews();
  }, [fetchStudents, fetchReviews]);

  const togglePresentOnly = async () => {
    const next = !presentOnly;
    setPresentOnly(next);
    if (next && presentIds === null) {
      setPresentLoading(true);
      try {
        const response = await API.get("/admin2/students/present-today/");
        setPresentIds(new Set((response.data.students || []).map((s) => s.id)));
        setPresentDate(response.data.date);
      } catch (err) {
        setError(err?.response?.data?.detail || "Unable to load today's present students.");
        setPresentOnly(false);
      } finally {
        setPresentLoading(false);
      }
    }
  };

  const handleApproveReview = async (reviewId) => {
    setActionLoading(true);
    setActionNotice("");
    try {
      const response = await API.post(`/admin2/student-reviews/${reviewId}/approve/`, {
        reason: decisionReason.trim() || "Approved by Admin 2.",
      });
      setActionNotice(
        `Review approved. Assigned roll number: ${response.data.student.roll_no}`
      );
      setActiveActionId(null);
      setDecisionReason("");
      fetchReviews();
      fetchStudents();
    } catch (err) {
      setActionNotice(err?.response?.data?.detail || "Unable to approve registration.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectReview = async (reviewId) => {
    if (!decisionReason.trim()) {
      setActionNotice("A rejection reason is required.");
      return;
    }
    setActionLoading(true);
    setActionNotice("");
    try {
      await API.post(`/admin2/student-reviews/${reviewId}/reject/`, {
        reason: decisionReason.trim(),
      });
      setActionNotice("Registration rejected.");
      setActiveActionId(null);
      setDecisionReason("");
      fetchReviews();
    } catch (err) {
      setActionNotice(err?.response?.data?.detail || "Unable to reject registration.");
    } finally {
      setActionLoading(false);
    }
  };

  const classOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.student_class))).sort(),
    [students],
  );

  const pendingCount = useMemo(
    () => reviews.filter((r) => r.status === "PENDING").length,
    [reviews],
  );

  const shownStudents = students.filter(
    (s) =>
      `${s.roll_no} ${s.name}`.toLowerCase().includes(search.toLowerCase()) &&
      (className === "All" || s.student_class === className) &&
      (groupFilter === "All" || getStudentGroup(s) === groupFilter) &&
      (statusFilter === "All" || (s.status || "ACTIVE") === statusFilter) &&
      (!presentOnly || (presentIds && presentIds.has(s.id))),
  );

  const shownReviews = reviews.filter(
    (r) => reviewStatusFilter === "ALL" || r.status === reviewStatusFilter,
  );

  return (
    <>
      <PageHead
        title="Students"
        subtitle="Search student records, track status, and verify registration reviews"
      />

      {/* Main Tab Navigation */}
      <div className="a2-tabs" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`a2-tab ${activeTab === "students" ? "active" : ""}`}
          onClick={() => setActiveTab("students")}
        >
          Enrolled Students ({students.length})
        </button>
        <button
          type="button"
          className={`a2-tab ${activeTab === "reviews" ? "active" : ""}`}
          onClick={() => setActiveTab("reviews")}
          style={{ position: "relative" }}
        >
          Registration Reviews
          {pendingCount > 0 && (
            <span
              style={{
                marginLeft: 8,
                padding: "2px 7px",
                borderRadius: "9999px",
                fontSize: "11px",
                fontWeight: 700,
                background: "var(--a2-gold, #b45309)",
                color: "#ffffff",
              }}
            >
              {pendingCount} Pending
            </span>
          )}
        </button>
      </div>

      {actionNotice && (
        <div
          className="a2-note"
          style={{
            marginBottom: 16,
            background: actionNotice.toLowerCase().includes("rejected") ? "#fee2e2" : "#ecfdf5",
            color: actionNotice.toLowerCase().includes("rejected") ? "#991b1b" : "#065f46",
          }}
        >
          {actionNotice}
        </div>
      )}

      {/* TAB 1: ENROLLED STUDENTS */}
      {activeTab === "students" && (
        <section className="a2-panel">
          <div className="a2-filters">
            <input
              aria-label="Search students"
              placeholder="Search name or roll number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by class"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
            >
              <option value="All">All Classes</option>
              {classOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
            >
              <option value="All">All Groups</option>
              {GROUP_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REMOVED">Removed</option>
            </select>
            <button
              type="button"
              className={`a2-button small ${presentOnly ? "" : "secondary"}`}
              onClick={togglePresentOnly}
              disabled={presentLoading}
            >
              {presentLoading ? "Loading…" : presentOnly ? "Present Today ✓" : "Present Today"}
            </button>
          </div>
          {presentOnly && presentDate ? (
            <p className="a2-note" style={{ marginTop: 0 }}>
              Showing students marked present on {String(presentDate)}.
            </p>
          ) : null}
          {loading && <p>Loading…</p>}
          {error && <p className="a2-note">{error}</p>}
          {!loading && !error && (
            <div className="a2-table-wrap">
              <table className="a2-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Name</th>
                    <th>Class</th>
                    <th>Group</th>
                    <th>School</th>
                    <th>Status</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {shownStudents.map((s) => (
                    <tr className="clickable" key={s.id}>
                      <td>
                        <Link className="a2-link" to={`/admin2/students/${s.id}`}>
                          {s.roll_no}
                        </Link>
                      </td>
                      <td>
                        <Link className="a2-link" to={`/admin2/students/${s.id}`}>
                          {s.name}
                        </Link>
                      </td>
                      <td>{s.student_class}</td>
                      <td>{getStudentGroup(s)}</td>
                      <td>{s.school_name}</td>
                      <td>
                        <Badge tone={s.status === "REMOVED" ? "red" : "green"}>
                          {s.status || "ACTIVE"}
                        </Badge>
                      </td>
                      <td>{s.created_at ? String(s.created_at).slice(0, 10) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!loading && !error && !shownStudents.length && (
            <div className="a2-empty">No students match these filters.</div>
          )}
        </section>
      )}

      {/* TAB 2: REGISTRATION REVIEWS */}
      {activeTab === "reviews" && (
        <section className="a2-panel">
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
              <h3 style={{ margin: 0 }}>Student Registration Reviews</h3>
              <p style={{ margin: "4px 0 0", color: "var(--a2-muted)", fontSize: "14px" }}>
                Verify suspected re-registration attempts of previously removed students.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {["PENDING", "ALL", "APPROVED", "REJECTED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`a2-button small ${reviewStatusFilter === st ? "" : "secondary"}`}
                  onClick={() => setReviewStatusFilter(st)}
                >
                  {st === "PENDING"
                    ? `Pending (${pendingCount})`
                    : st === "ALL"
                    ? "All"
                    : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {reviewsLoading && <p>Loading reviews…</p>}
          {reviewsError && <p className="a2-note">{reviewsError}</p>}

          {!reviewsLoading && !reviewsError && (
            <div className="a2-table-wrap">
              <table className="a2-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Class</th>
                    <th>School</th>
                    <th>Suspected Match</th>
                    <th>Status</th>
                    <th>Audit & Decisions</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shownReviews.map((r) => {
                    const isPending = r.status === "PENDING";
                    const isDeciding = activeActionId === r.id;

                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.name}</strong>
                          <br />
                          <small style={{ color: "var(--a2-muted)" }}>
                            Review #{r.id} · {String(r.created_at).slice(0, 10)}
                          </small>
                        </td>
                        <td>{r.student_class}</td>
                        <td>{r.school_name}</td>
                        <td>
                          <div style={{ fontSize: "13px" }}>
                            <strong>{r.matched_student_name}</strong> (Roll: {r.matched_student_roll_no})
                            <br />
                            <small style={{ color: "var(--a2-muted)" }}>
                              School: {r.matched_student_school} · Class {r.matched_student_class}
                            </small>
                            {r.match_reasons?.combined_score && (
                              <div style={{ fontSize: "11px", color: "var(--a2-gold, #b45309)" }}>
                                Match confidence: {(r.match_reasons.combined_score * 100).toFixed(0)}%
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          <Badge
                            tone={
                              r.status === "APPROVED"
                                ? "green"
                                : r.status === "REJECTED"
                                ? "red"
                                : "gold"
                            }
                          >
                            {r.status}
                          </Badge>
                        </td>
                        <td>
                          {r.status === "PENDING" ? (
                            <span style={{ color: "var(--a2-muted)", fontSize: "12px" }}>
                              Awaiting Admin 2 decision
                            </span>
                          ) : (
                            <div style={{ fontSize: "12px" }}>
                              <div>
                                <strong>{r.status === "APPROVED" ? "Approved" : "Rejected"}</strong> by{" "}
                                {r.decided_by_username || "Admin 2"} on{" "}
                                {r.decided_at ? String(r.decided_at).slice(0, 10) : "—"}
                              </div>
                              {r.decision_reason && (
                                <div style={{ color: "var(--a2-muted)", marginTop: 2 }}>
                                  Reason: &ldquo;{r.decision_reason}&rdquo;
                                </div>
                              )}
                              {r.created_student_roll_no && (
                                <div style={{ color: "var(--a2-green, #166534)", fontWeight: 600, marginTop: 2 }}>
                                  Assigned Roll: {r.created_student_roll_no}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          {isPending && !isDeciding && (
                            <button
                              type="button"
                              className="a2-button small"
                              onClick={() => {
                                setActiveActionId(r.id);
                                setDecisionReason("");
                                setActionNotice("");
                              }}
                            >
                              Decide
                            </button>
                          )}

                          {isPending && isDeciding && (
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 6,
                                minWidth: 200,
                              }}
                            >
                              <input
                                placeholder="Decision reason (required for reject)"
                                value={decisionReason}
                                onChange={(e) => setDecisionReason(e.target.value)}
                                style={{ fontSize: "12px", padding: "4px 8px" }}
                              />
                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  className="a2-button small"
                                  disabled={actionLoading}
                                  onClick={() => handleApproveReview(r.id)}
                                >
                                  {actionLoading ? "…" : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  className="a2-button danger small"
                                  disabled={actionLoading || !decisionReason.trim()}
                                  onClick={() => handleRejectReview(r.id)}
                                >
                                  {actionLoading ? "…" : "Reject"}
                                </button>
                                <button
                                  type="button"
                                  className="a2-button secondary small"
                                  onClick={() => {
                                    setActiveActionId(null);
                                    setDecisionReason("");
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!reviewsLoading && !reviewsError && !shownReviews.length && (
            <div className="a2-empty">No registration reviews match this filter.</div>
          )}
        </section>
      )}
    </>
  );
}
