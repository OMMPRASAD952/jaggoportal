import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Search } from "lucide-react";
import { Badge, PageHead } from "./Admin2Layout";
import API from "../services/api";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatYearMonth(date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function toLocalDateString(year, month, day) {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export default function Admin2Holidays() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [viewDate, setViewDate] = useState(() => new Date());
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const [savingId, setSavingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const todayStr = useMemo(() => {
    const now = new Date();
    return toLocalDateString(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/admin2/holidays/");
      setHolidays(response.data.holidays || []);
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to load holidays.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const prevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setViewDate(now);
    setDate(todayStr);
  };

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const holidayMap = new Map();
    for (const h of holidays) {
      if (!holidayMap.has(h.date)) {
        holidayMap.set(h.date, []);
      }
      holidayMap.get(h.date).push(h);
    }

    const days = [];

    // Previous month overflow days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, dayNum);
      const dateStr = toLocalDateString(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate());
      days.push({
        dayNum,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        holidays: holidayMap.get(dateStr) || [],
      });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateStr = toLocalDateString(year, month, d);
      days.push({
        dayNum: d,
        dateStr,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        holidays: holidayMap.get(dateStr) || [],
      });
    }

    // Next month overflow days to complete 7-column rows (up to 35 or 42 cells)
    const totalCells = days.length <= 35 ? 35 : 42;
    const remaining = totalCells - days.length;
    for (let nextDay = 1; nextDay <= remaining; nextDay++) {
      const nextDate = new Date(year, month + 1, nextDay);
      const dateStr = toLocalDateString(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
      days.push({
        dayNum: nextDay,
        dateStr,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        holidays: holidayMap.get(dateStr) || [],
      });
    }

    return days;
  }, [viewDate, holidays, todayStr]);

  const handleDayClick = (day) => {
    setDate(day.dateStr);
    setFormError("");
    const existing = day.holidays[0];
    if (existing) {
      setName(existing.name);
    } else {
      setName("");
    }
  };

  const createHoliday = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!date || !name.trim()) {
      setFormError("Date and name are both required.");
      return;
    }

    // Check duplicate date on client first to provide clear instant feedback
    if (holidays.some((h) => h.date === date)) {
      setFormError(`A holiday is already recorded for ${date}. Edit or deactivate it below instead.`);
      return;
    }

    setCreating(true);
    try {
      const response = await API.post("/admin2/holidays/", { date, name: name.trim() });
      setHolidays((prev) => [response.data.holiday, ...prev]);
      setDate("");
      setName("");
    } catch (err) {
      const data = err?.response?.data;
      setFormError(
        data?.date?.[0] || data?.name?.[0] || data?.detail || "Unable to create this holiday.",
      );
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (holiday) => {
    setSavingId(holiday.id);
    try {
      const response = await API.patch(`/admin2/holidays/${holiday.id}/`, {
        is_active: !holiday.is_active,
      });
      setHolidays((prev) => prev.map((h) => (h.id === holiday.id ? response.data.holiday : h)));
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to update this holiday.");
    } finally {
      setSavingId(null);
    }
  };

  const filteredHolidays = useMemo(() => {
    if (!searchTerm.trim()) return holidays;
    const q = searchTerm.toLowerCase();
    return holidays.filter(
      (h) => h.name.toLowerCase().includes(q) || h.date.includes(q),
    );
  }, [holidays, searchTerm]);

  return (
    <>
      <PageHead
        title="School Holiday Calendar"
        subtitle="Manage official school holidays, visual calendar scheduling, and active operational statuses"
      />

      {/* Interactive Calendar Panel */}
      <section className="a2-panel a2-calendar-card" aria-label="Interactive holiday calendar">
        <div className="a2-calendar-head">
          <div className="flex items-center gap-3">
            <CalendarIcon className="h-6 w-6 text-[#0F4D33]" aria-hidden="true" />
            <h3 className="a2-calendar-title">{formatYearMonth(viewDate)}</h3>
          </div>
          <div className="a2-calendar-nav">
            <button
              type="button"
              className="a2-button small secondary"
              onClick={prevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} /> Prev
            </button>
            <button
              type="button"
              className="a2-button small secondary"
              onClick={goToToday}
            >
              Today
            </button>
            <button
              type="button"
              className="a2-button small secondary"
              onClick={nextMonth}
              aria-label="Next month"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="a2-calendar-legend">
          <div className="a2-legend-item">
            <span className="a2-legend-dot active-hol" />
            <span>Active Holiday (School Closed)</span>
          </div>
          <div className="a2-legend-item">
            <span className="a2-legend-dot inactive-hol" />
            <span>Inactive Holiday (Unscheduled)</span>
          </div>
          <div className="a2-legend-item">
            <span className="a2-legend-dot today-dot" />
            <span>Today</span>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="a2-calendar-grid">
          {WEEKDAYS.map((w) => (
            <div className="a2-cal-day-header" key={w}>
              {w}
            </div>
          ))}

          {calendarDays.map((day) => {
            const isSelected = date === day.dateStr;
            const hasHolidays = day.holidays.length > 0;
            return (
              <div
                key={day.dateStr}
                role="button"
                tabIndex={0}
                aria-label={`${day.dateStr}${hasHolidays ? `: ${day.holidays.map((h) => h.name).join(", ")}` : ""}`}
                className={`a2-cal-cell ${!day.isCurrentMonth ? "other-month" : ""} ${day.isToday ? "today" : ""} ${isSelected ? "selected" : ""}`}
                onClick={() => handleDayClick(day)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleDayClick(day);
                  }
                }}
              >
                <div className="a2-cal-num-row">
                  <span className="a2-cal-num">{day.dayNum}</span>
                  {day.isToday && (
                    <span className="rounded bg-[#fef9ed] px-1 py-0.5 text-[0.62rem] font-bold text-[#8f6515]">
                      Today
                    </span>
                  )}
                </div>

                {day.holidays.map((h) => (
                  <span
                    key={h.id}
                    className={`a2-cal-tag ${h.is_active ? "active" : "inactive"}`}
                    title={`${h.name} (${h.is_active ? "Active" : "Inactive"})`}
                  >
                    {h.name}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Holiday Form Panel */}
      <section className="a2-panel" id="add-holiday-panel">
        <h3 style={{ marginTop: 0 }}>Add a Holiday</h3>
        <p style={{ margin: "0 0 16px", color: "var(--a2-muted)", fontSize: "13.5px" }}>
          Select any date directly on the calendar above or enter a date below to record an official holiday.
        </p>

        <form className="a2-form-grid" onSubmit={createHoliday}>
          <div className="a2-field">
            <label htmlFor="holiday-date">Date</label>
            <input
              id="holiday-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="a2-field">
            <label htmlFor="holiday-name">Holiday Name</label>
            <input
              id="holiday-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Gandhi Jayanti, Durga Puja"
              required
            />
          </div>

          {formError && (
            <div className="a2-field full">
              <p className="a2-note" style={{ color: "var(--a2-red)" }}>
                {formError}
              </p>
            </div>
          )}

          <div className="a2-field full" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button className="a2-button" type="submit" disabled={creating}>
              {creating ? "Adding Holiday…" : "Add Holiday to Calendar"}
            </button>
            {date && (
              <button
                type="button"
                className="a2-button secondary small"
                onClick={() => {
                  setDate("");
                  setName("");
                  setFormError("");
                }}
              >
                Clear Selection
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Complete Holidays Table Panel */}
      <section className="a2-panel" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h3 style={{ margin: 0 }}>All Scheduled Holidays</h3>
            <p style={{ margin: "4px 0 0", color: "var(--a2-muted)", fontSize: "13px" }}>
              Total: {holidays.length} recorded ({holidays.filter((h) => h.is_active).length} active,{" "}
              {holidays.filter((h) => !h.is_active).length} inactive)
            </p>
          </div>

          <div style={{ position: "relative", minWidth: 220 }}>
            <Search
              size={15}
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--a2-muted)" }}
            />
            <input
              type="text"
              placeholder="Filter holidays…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 32, width: "100%", fontSize: 13 }}
            />
          </div>
        </div>

        {loading && <p>Loading holidays…</p>}
        {error && <p className="a2-note">{error}</p>}

        {!loading && !error && (
          <div className="a2-table-wrap">
            <table className="a2-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Holiday Name</th>
                  <th>Operating Status</th>
                  <th>Added by</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHolidays.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <strong>{h.date}</strong>
                    </td>
                    <td>{h.name}</td>
                    <td>
                      <Badge tone={h.is_active ? "green" : "red"}>
                        {h.is_active ? "Active Holiday" : "Inactive"}
                      </Badge>
                    </td>
                    <td>{h.created_by_username || "—"}</td>
                    <td>
                      <button
                        className="a2-button small secondary"
                        type="button"
                        disabled={savingId === h.id}
                        onClick={() => toggleActive(h)}
                      >
                        {h.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredHolidays.length === 0 && (
              <p className="a2-empty">
                {searchTerm ? "No holidays match your filter." : "No holidays added yet."}
              </p>
            )}
          </div>
        )}
      </section>
    </>
  );
}
