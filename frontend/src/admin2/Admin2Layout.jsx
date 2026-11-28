import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarOff,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  Shield,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import "./Admin2.css";
import JaagoBg from "./JaagoBg";

const navItems = [
  { to: "/admin2/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin2/overview", label: "Overview", icon: ClipboardList },
  { to: "/admin2/school-day-status", label: "Day Status", icon: Calendar },
  { to: "/admin2/holidays", label: "Holidays", icon: CalendarOff },
  { to: "/admin2/students", label: "Students", icon: GraduationCap },
  { to: "/admin2/volunteers", label: "Volunteers", icon: Users },
  { to: "/admin2/roster", label: "Registered Volunteers", icon: UserCheck },
  { to: "/admin2/caution", label: "Caution", icon: AlertTriangle },
  { to: "/admin2/access-requests", label: "Requests", icon: Shield },
  { to: "/admin2/assignments", label: "Assignments", icon: FileSpreadsheet },
  { to: "/admin2/daily-png", label: "Daily PNG", icon: FileText },
];

export default function Admin2Layout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAccountPage =
    pathname === "/admin2/signin" ||
    pathname === "/admin2/forgot-password" ||
    pathname === "/admin2/reset-password";

  if (isAccountPage) return <Outlet />;

  return (
    <div className="admin2-page jaago-page">
      <JaagoBg />
      <div className="admin2-shell">
        <header className="admin2-header">
          <div className="flex items-center gap-4">
            <img className="admin2-logo" src="/jaago-attendance-logo.jpeg" alt="Jaago Portal" />
          </div>
          <div className="admin2-heading">
            <p className="admin2-kicker">Admin 2 Executive Suite</p>
            <h1>School Management & Operations</h1>
            <p>
              School calendar, volunteer duty allocations, student records, and performance metrics
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="admin2-date">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(15,77,51,0.2)] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0f4d33] shadow-2xs transition-all hover:bg-[#edfbf3] hover:shadow-xs active:scale-95"
            >
              <Home className="h-3.5 w-3.5" /> Portal Home
            </Link>
          </div>
        </header>

        <nav className="admin2-nav" aria-label="Admin 2 navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeProps={{ className: "active" }}
              className="inline-flex items-center gap-2"
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <main className="admin2-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="a2-page-head">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="a2-actions">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = "" }) {
  return <span className={`a2-badge ${tone}`}>{children}</span>;
}
