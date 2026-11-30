import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Home,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
} from "lucide-react";
import API from "../services/api";
import JaagoBg from "../admin2/JaagoBg";
import "./signup.css";

export const CLASS_GROUPS = [
  {
    groupLabel: "Group A",
    options: [
      { value: "LKG", label: "LKG (Kindergarten A)" },
      { value: "UKG", label: "UKG (Kindergarten B)" },
    ],
  },
  {
    groupLabel: "Group B",
    options: [
      { value: "1", label: "Class 1" },
      { value: "2", label: "Class 2" },
      { value: "3", label: "Class 3" },
    ],
  },
  {
    groupLabel: "Group C",
    options: [
      { value: "4", label: "Class 4" },
      { value: "5", label: "Class 5" },
      { value: "6", label: "Class 6" },
    ],
  },
  {
    groupLabel: "Group D",
    options: [
      { value: "7", label: "Class 7" },
      { value: "8", label: "Class 8" },
    ],
  },
  {
    groupLabel: "Group E",
    options: [
      { value: "9", label: "Class 9" },
      { value: "10", label: "Class 10" },
    ],
  },
];

export const RAW_GROUP_TO_LABEL = {
  ClassA: "Group A",
  ClassB: "Group B",
  ClassC: "Group C",
  ClassD: "Group D",
  ClassE: "Group E",
};

export const CLASS_TO_GROUP_LABEL = {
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

export function formatStudentGroup(rawGroup, studentClass) {
  if (rawGroup && RAW_GROUP_TO_LABEL[rawGroup]) {
    return RAW_GROUP_TO_LABEL[rawGroup];
  }
  if (rawGroup && typeof rawGroup === "string" && rawGroup.startsWith("Group ")) {
    return rawGroup;
  }
  const normalizedClass = String(studentClass || "").replace(/^Class\s*/i, "").trim();
  if (CLASS_TO_GROUP_LABEL[normalizedClass]) {
    return CLASS_TO_GROUP_LABEL[normalizedClass];
  }
  return rawGroup || "—";
}

export default function StudentSignup() {
  const [activeTab, setActiveTab] = useState("register");

  // Registration state
  const [formData, setFormData] = useState({
    name: "",
    student_class: "",
    school_name: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  // Student Lookup state (Student Hub feature)
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupData, setLookupData] = useState(null);
  const [lookupError, setLookupError] = useState("");

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardLoaded, setLeaderboardLoaded] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);

    if (!formData.name.trim()) {
      setError("Please enter the student's full name.");
      return;
    }
    if (!formData.student_class) {
      setError("Please select the student's class.");
      return;
    }
    if (!formData.school_name.trim()) {
      setError("Please enter the school or institution name.");
      return;
    }

    setLoading(true);
    try {
      const response = await API.post("/students/register/", {
        name: formData.name.trim(),
        student_class: formData.student_class,
        school_name: formData.school_name.trim(),
      });

      setSuccess(response.data);
      setFormData({
        name: "",
        student_class: "",
        school_name: "",
      });
    } catch (err) {
      const responseData = err.response?.data;
      if (responseData) {
        const messages = [];
        Object.entries(responseData).forEach(([field, value]) => {
          if (Array.isArray(value)) {
            messages.push(`${field}: ${value.join(", ")}`);
          } else if (typeof value === "string") {
            messages.push(`${field}: ${value}`);
          }
        });
        setError(
          messages.length > 0 ? messages.join(" | ") : "Registration could not be completed.",
        );
      } else {
        setError("Unable to connect to the Jaago server. Please check connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;

    setLookupLoading(true);
    setLookupError("");
    setLookupData(null);

    try {
      // Try fetching 14-day history for this student identifier
      const res = await API.get(`/students/${lookupQuery.trim()}/14-day-history/`);
      setLookupData(res.data);
    } catch (err) {
      setLookupError(
        err?.response?.data?.error ||
          "Student record not found. Note: A valid numeric Student ID from roll verification is required for record lookup.",
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const loadLeaderboard = async () => {
    if (leaderboardLoaded) return;
    setLeaderboardLoading(true);
    try {
      const res = await API.get("/students/xp/leaderboard/");
      setLeaderboard(res.data.leaderboard || []);
      setLeaderboardLoaded(true);
    } catch {
      // May require authentication
      setLeaderboard([]);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  return (
    <div className="student-signup-page jaago-page">
      <JaagoBg />

      <div className="student-signup-card" style={{ maxWidth: 760 }}>
        {/* Top Header bar with Back to Home */}
        <div className="mb-6 flex items-center justify-between border-b border-[#e3d9c7] pb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4d33] transition-colors hover:text-[#176846]"
          >
            <Home className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="flex items-center gap-1.5 rounded-full bg-[#edfbf3] px-3 py-1 text-xs font-bold text-[#0f4d33]">
            <Sparkles className="h-3.5 w-3.5 text-[#d4a338]" /> Student Gateway
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="mb-6 grid grid-cols-3 gap-2 rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("register")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
              activeTab === "register"
                ? "bg-[#0f4d33] text-white shadow-xs"
                : "text-[#596a60] hover:text-[#1b2d24]"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" /> Register Student
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lookup")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
              activeTab === "lookup"
                ? "bg-[#0f4d33] text-white shadow-xs"
                : "text-[#596a60] hover:text-[#1b2d24]"
            }`}
          >
            <Search className="h-3.5 w-3.5" /> Learning Hub
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("leaderboard");
              loadLeaderboard();
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all ${
              activeTab === "leaderboard"
                ? "bg-[#0f4d33] text-white shadow-xs"
                : "text-[#596a60] hover:text-[#1b2d24]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#d4a338]" /> XP Leaderboard
          </button>
        </div>

        {/* TAB 1: REGISTRATION */}
        {activeTab === "register" && (
          <>
            <div className="student-signup-header">
              <h1>Student Registration</h1>
              <p>Enroll a new learner into the Jaago classroom operations system</p>
            </div>

            {error && <div className="error-message">{error}</div>}

            {success ? (
              success.status === "PENDING_REVIEW" ? (
                <div className="student-success">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef9c3] text-[#854d0e]">
                    <Clock className="h-8 w-8" />
                  </div>
                  <h2 style={{ color: "#854d0e" }}>Registration Pending Verification</h2>
                  <p className="my-2 text-sm font-semibold text-[#713f12]">
                    Your registration has been received and is pending administrative verification.
                  </p>
                  <div className="my-4 space-y-1 text-sm text-[#596a60]">
                    <p>
                      Full Name: <strong className="text-[#1b2d24]">{success.name}</strong>
                    </p>
                    <p>
                      School: <strong className="text-[#1b2d24]">{success.school_name}</strong>
                    </p>
                    <p>
                      Class: <strong className="text-[#1b2d24]">{success.student_class}</strong>
                    </p>
                  </div>
                  <p className="roll-info text-xs">
                    A portal administrator will review this registration before issuing an official roll number.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSuccess(null)}
                      className="jaago-btn-primary rounded-xl px-5 py-2.5 text-sm"
                    >
                      Register Another Student
                    </button>
                    <Link to="/" className="jaago-btn-secondary rounded-xl px-5 py-2.5 text-sm">
                      Return to Homepage
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="student-success">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edfbf3] text-[#0f4d33]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h2>Student Enrolled Successfully!</h2>
                  <div className="my-3 space-y-1 text-sm text-[#596a60]">
                    <p>
                      Full Name: <strong className="text-[#1b2d24]">{success.name}</strong>
                    </p>
                    <p>
                      School: <strong className="text-[#1b2d24]">{success.school_name}</strong>
                    </p>
                    <p>
                      Class: <strong className="text-[#1b2d24]">{success.student_class}</strong>
                    </p>
                    {(success.group || success.student_class) && (
                      <p>
                        Assigned Group:{" "}
                        <strong className="text-[#0f4d33]">
                          {formatStudentGroup(success.group, success.student_class)}
                        </strong>
                      </p>
                    )}
                  </div>

                  <div className="roll-number-box">
                    <span>Official Student Roll Number</span>
                    <strong>{success.roll_no}</strong>
                  </div>

                  <p className="roll-info text-xs">
                    This roll number is permanently assigned for daily attendance, teacher progress
                    tracking, and XP awards.
                  </p>

                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSuccess(null)}
                      className="jaago-btn-primary rounded-xl px-5 py-2.5 text-sm"
                    >
                      Register Another Student
                    </button>
                    <Link to="/" className="jaago-btn-secondary rounded-xl px-5 py-2.5 text-sm">
                      Return to Homepage
                    </Link>
                  </div>
                </div>
              )
            ) : (
              <form onSubmit={handleSubmit} className="student-signup-form">
                <div className="form-group">
                  <label htmlFor="student-name">Student Full Name</label>
                  <input
                    id="student-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Priyanshu Mohanty"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="school-name">School / Institution Name</label>
                  <input
                    id="school-name"
                    type="text"
                    name="school_name"
                    value={formData.school_name}
                    onChange={handleChange}
                    placeholder="e.g. Saraswati Shishu Mandir"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="student-class">Class Level</label>
                  <select
                    id="student-class"
                    name="student_class"
                    value={formData.student_class}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- Choose Class --</option>
                    {CLASS_GROUPS.map((group) => (
                      <optgroup key={group.groupLabel} label={group.groupLabel}>
                        {group.options.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="auto-roll-info">
                  <GraduationCap className="h-6 w-6 text-[#d4a338]" />
                  <div>
                    <strong>Automated Roll Number Generation</strong>
                    <span className="block text-xs">
                      A unique identifier (e.g., JAA0935) will be generated upon submission.
                    </span>
                  </div>
                </div>

                <button type="submit" className="student-register-button mt-3" disabled={loading}>
                  {loading ? "Registering Student..." : "Register Student"}
                </button>
              </form>
            )}
          </>
        )}

        {/* TAB 2: LEARNING HUB & LOOKUP */}
        {activeTab === "lookup" && (
          <div className="py-2 text-left">
            <div className="student-signup-header">
              <h1>Student Learning Hub</h1>
              <p>Check 14-day attendance records, homework status, and earned learning XP</p>
            </div>

            <form onSubmit={handleLookup} className="mb-6 flex gap-2">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Enter Student ID (e.g. 1, 2, 3)"
                className="jaago-input flex-1"
                required
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="jaago-btn-primary rounded-xl px-5 text-sm"
              >
                {lookupLoading ? "Looking up..." : "Lookup Record"}
              </button>
            </form>

            {lookupError && <div className="error-message">{lookupError}</div>}

            {lookupData && (
              <div className="space-y-6">
                {/* Profile card */}
                <div className="rounded-2xl border border-[#e3d9c7] bg-[#fbf9f4] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-[#1b2d24]">
                        {lookupData.student?.name}
                      </h3>
                      <p className="text-xs text-[#596a60]">
                        Roll No:{" "}
                        <strong className="text-[#0f4d33]">{lookupData.student?.roll_no}</strong> |
                        Class: {lookupData.student?.student_class} (
                        {formatStudentGroup(
                          lookupData.student?.group,
                          lookupData.student?.student_class,
                        )}
                        )
                      </p>
                      <p className="text-xs text-[#596a60]">
                        School: {lookupData.student?.school_name}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#d4a338] bg-[#fef9ed] px-3 py-2 text-center">
                      <div className="text-[0.65rem] font-bold text-[#8f6515] uppercase">
                        Total XP
                      </div>
                      <div className="text-xl font-extrabold text-[#0f4d33]">
                        {lookupData.records?.reduce((s, r) => s + (r.total_xp_earned || 0), 0)} XP
                      </div>
                    </div>
                  </div>
                </div>

                {/* 14 Day Attendance & Homework History */}
                <div>
                  <h4 className="mb-2 text-sm font-bold text-[#1b2d24]">
                    Recent 14-Day Activity Record
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-[#e3d9c7]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#fbf9f4] text-[#596a60]">
                        <tr>
                          <th className="p-2.5">Date</th>
                          <th className="p-2.5">Day</th>
                          <th className="p-2.5">Attendance</th>
                          <th className="p-2.5">Homework</th>
                          <th className="p-2.5">XP Earned</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e3d9c7]">
                        {lookupData.records?.map((rec) => (
                          <tr key={rec.date} className="hover:bg-[#fbf9f4]/50">
                            <td className="p-2.5 font-medium">{rec.date}</td>
                            <td className="p-2.5 text-[#596a60]">{rec.day}</td>
                            <td className="p-2.5">
                              <span
                                className={`jaago-pill ${
                                  rec.attendance_status === "PRESENT"
                                    ? "jaago-pill-present"
                                    : rec.attendance_status === "ABSENT"
                                      ? "jaago-pill-absent"
                                      : "jaago-pill-gold"
                                }`}
                              >
                                {rec.attendance_status}
                              </span>
                            </td>
                            <td className="p-2.5">
                              {rec.homework_total
                                ? `${rec.homework_completed}/${rec.homework_total} done`
                                : "—"}
                            </td>
                            <td className="p-2.5 font-bold text-[#0f4d33]">
                              +{rec.total_xp_earned} XP
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: XP LEADERBOARD */}
        {activeTab === "leaderboard" && (
          <div className="py-2 text-left">
            <div className="student-signup-header">
              <h1>Student XP Leaderboard</h1>
              <p>Top achieving students based on verified homework completion</p>
            </div>

            {leaderboardLoading ? (
              <p className="py-6 text-center text-sm text-[#596a60]">Loading leaderboard...</p>
            ) : leaderboard.length === 0 ? (
              <div className="rounded-xl border border-[#e3d9c7] bg-[#fbf9f4] p-6 text-center text-xs text-[#596a60]">
                <Award className="mx-auto mb-2 h-8 w-8 text-[#d4a338]" />
                <p>
                  Leaderboard records require an active student session or will populate as students
                  complete verified assignments.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#e3d9c7]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fbf9f4] text-[#596a60]">
                    <tr>
                      <th className="p-3">Rank</th>
                      <th className="p-3">Student</th>
                      <th className="p-3">Roll No</th>
                      <th className="p-3">Class</th>
                      <th className="p-3 text-right">Total XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3d9c7]">
                    {leaderboard.map((item) => (
                      <tr key={item.student_id} className="hover:bg-[#fbf9f4]/60">
                        <td className="p-3 font-bold text-[#0f4d33]">#{item.rank}</td>
                        <td className="p-3 font-semibold text-[#1b2d24]">{item.name}</td>
                        <td className="p-3 text-[#596a60]">{item.roll_no}</td>
                        <td className="p-3">
                          Class {item.student_class} (
                          {formatStudentGroup(item.group, item.student_class)})
                        </td>
                        <td className="p-3 text-right font-bold text-[#d4a338]">
                          {item.total_xp} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
