import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  Linkedin,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

type PortalLink = { label: string; to: string };

type Developer = {
  name: string;
  role: string;
  bio: string;
  linkedin: string;
  initials: string;
  badge: string;
};

const developers: Developer[] = [
  {
    name: "Dibyaranjan Sahu",
    role: "Backend Architect & API Developer",
    badge: "Django & REST Framework",
    bio: "Passionate about creating scalable architectures that deliver meaningful social impact. Built the high-performance Django REST engine, JWT role security, and real-time operations API powering the Jaago platform.",
    linkedin:
      "https://www.linkedin.com/in/dibyaranjan-sahu-843534339?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    initials: "DS",
  },
  {
    name: "Hitesh Kumar Satpathy",
    role: "Frontend Engineer & UI Architect",
    badge: "React & TanStack",
    bio: "Dedicated to designing accessible, high-performance web experiences. Crafted the interactive frontend flows, dynamic student workflows, and responsive component library across the portal.",
    linkedin:
      "https://www.linkedin.com/in/hitesh-kumar-satpathy-46922a35b?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    initials: "HS",
  },
  {
    name: "Omm Prasad Sahoo",
    role: "Deployment Engineer & Systems",
    badge: "Cloud & DevOps",
    bio: "Focused on bridging robust software with reliable, production-ready cloud deployment. Ensured seamless performance, continuous integration, and secure portal infrastructure for learners and teachers.",
    linkedin:
      "https://www.linkedin.com/in/omm-prasad-sahoo-934a45336?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    initials: "OS",
  },
];

const portalChoices: {
  title: string;
  tag: string;
  description: string;
  action: string;
  to: string;
  icon: typeof GraduationCap;
  theme: "forest" | "gold" | "emerald" | "amber";
  highlights: string[];
  links: PortalLink[];
}[] = [
  {
    title: "Student Portal",
    tag: "Learner Gateway",
    description:
      "Register new learners, receive verified roll numbers, track attendance history, review daily homework, and follow student XP progress.",
    highlights: [
      "Verified Roll Number Generation",
      "14-Day Attendance & Homework History",
      "Gamified XP Progress & Badges",
    ],
    action: "Register as Student",
    to: "/student/signup",
    icon: GraduationCap,
    theme: "forest",
    links: [],
  },
  {
    title: "Volunteer Portal",
    tag: "Teaching & Mentorship",
    description:
      "Sign in or register as a volunteer instructor. View today's teaching and checking assignments, launch work sessions, and record classroom progress.",
    highlights: [
      "Live Work Session Management",
      "Classroom Teaching & Homework Checking",
      "Special Duty Coverage & Substitutions",
    ],
    action: "Volunteer Sign Up",
    to: "/teacher/signup",
    icon: Users,
    theme: "emerald",
    links: [
      { label: "Sign In", to: "/teacher/signin" },
      { label: "Forgot password?", to: "/teacher/forgot-password" },
    ],
  },
  {
    title: "Admin 1 Attendance",
    tag: "Daily Operations",
    description:
      "Launch and supervise timed 10-minute attendance sessions, record student attendance by class cohort, and log volunteer classroom presence.",
    highlights: [
      "Timed 10-Minute Attendance Sessions",
      "LKG through Class 10 Cohort Tracking",
      "Volunteer On-Duty Verification",
    ],
    action: "Sign In as Admin 1",
    to: "/admin1/signin",
    icon: ClipboardList,
    theme: "gold",
    links: [{ label: "Forgot password?", to: "/admin1/forgot-password" }],
  },
  {
    title: "Admin 2 Management",
    tag: "Executive & Roster",
    description:
      "Manage school calendar status, configure holidays & playing days, allocate volunteer duties, review cautions, and generate daily reports.",
    highlights: [
      "Academic Calendar & Holiday Configuration",
      "Volunteer Duty & Assignment Rostering",
      "Caution Records & Daily Report Exports",
    ],
    action: "Sign In as Admin 2",
    to: "/admin2/signin",
    icon: ShieldCheck,
    theme: "amber",
    links: [{ label: "Forgot password?", to: "/admin2/forgot-password" }],
  },
];

export const Route = createFileRoute("/")(  {
  head: () => ({
    meta: [
      { title: "Jaago Teaching Portal — Empowering Education" },
      {
        name: "description",
        content:
          "Jaago Teaching Portal: a unified digital platform connecting students, volunteers, and administrators for transformative grassroots learning.",
      },
      { property: "og:title", content: "Jaago Teaching Portal" },
      {
        property: "og:description",
        content:
          "Jaago Teaching Portal — Empowering grassroots education through community mentorship.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="portal-home jaago-page flex min-h-screen flex-col">
      {/* Ambient background motifs */}
      <img
        className="jaago-ornament jaago-ornament-gold"
        src="/jaago-bg-gold-motif.png"
        alt=""
        aria-hidden="true"
      />
      <img
        className="jaago-ornament jaago-ornament-violet"
        src="/jaago-bg-violet-motif.png"
        alt=""
        aria-hidden="true"
      />

      {/* Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[oklch(0.89_0.022_85)] bg-[oklch(0.99_0.008_88_/_0.92)] shadow-xs backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center gap-3 no-underline transition-opacity hover:opacity-90 sm:gap-3.5"
            aria-label="Jaago Teaching Portal home"
          >
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[oklch(0.74_0.14_78_/_0.4)] bg-white p-0.5 shadow-sm sm:h-12 sm:w-12 sm:p-1">
              <img
                src="/jaago-attendance-logo.jpeg"
                alt="Jaago Emblem"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-serif text-lg font-bold tracking-tight text-[oklch(0.22_0.04_150)] sm:text-xl">
                  JAAGO
                </span>
                <span className="rounded-full bg-[oklch(0.94_0.05_82)] px-2 py-0.5 text-[0.6rem] font-bold tracking-wider text-[oklch(0.35_0.08_75)] uppercase sm:px-2.5 sm:text-[0.68rem]">
                  Portal
                </span>
              </div>
              <p className="hidden text-xs font-medium text-[oklch(0.48_0.03_130)] sm:block">
                Teaching & Learning Management
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
            <a
              href="#top"
              className="text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:text-[oklch(0.38_0.11_155)]"
            >
              Home
            </a>
            <a
              href="#roles"
              className="text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:text-[oklch(0.38_0.11_155)]"
            >
              Role Portals
            </a>
            <a
              href="#about"
              className="text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:text-[oklch(0.38_0.11_155)]"
            >
              About Us
            </a>
            <a
              href="#developers"
              className="text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:text-[oklch(0.38_0.11_155)]"
            >
              Developers
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/teacher/signin"
              className="hidden text-sm font-semibold text-[oklch(0.38_0.11_155)] transition-colors hover:text-[oklch(0.24_0.06_150)] sm:inline-block"
            >
              Volunteer Sign In
            </Link>
            <Link
              to="/student/signup"
              className="jaago-btn-primary rounded-xl px-3 py-1.5 text-xs shadow-sm sm:px-4 sm:py-2 sm:text-sm"
            >
              Register Student <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>

            {/* Mobile menu button */}
            <button
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[oklch(0.89_0.022_85)] bg-white text-[oklch(0.25_0.04_150)] transition-colors hover:bg-[oklch(0.96_0.015_88)] md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[oklch(0.89_0.022_85)] bg-white/98 px-4 py-4 backdrop-blur-md md:hidden">
            <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
              <a
                href="#top"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:bg-[oklch(0.96_0.015_88)]"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </a>
              <a
                href="#roles"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:bg-[oklch(0.96_0.015_88)]"
                onClick={() => setMobileMenuOpen(false)}
              >
                Role Portals
              </a>
              <a
                href="#about"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:bg-[oklch(0.96_0.015_88)]"
                onClick={() => setMobileMenuOpen(false)}
              >
                About Us
              </a>
              <a
                href="#developers"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[oklch(0.25_0.04_150)] transition-colors hover:bg-[oklch(0.96_0.015_88)]"
                onClick={() => setMobileMenuOpen(false)}
              >
                Developers
              </a>
              <div className="mt-1 border-t border-[oklch(0.92_0.015_88)] pt-3">
                <Link
                  to="/teacher/signin"
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-[oklch(0.38_0.11_155)] transition-colors hover:bg-[oklch(0.96_0.015_88)]"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Volunteer Sign In
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main id="top" className="relative z-10 flex-1">
        {/* ═══════════════════════════════════════════════════
            HERO SECTION — Premium with watermark & intro
            ═══════════════════════════════════════════════════ */}
        <section
          className="portal-intro jaago-hero relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28"
          aria-labelledby="portal-heading"
        >
          {/* Watermark behind hero content */}
          <img
            className="jaago-watermark"
            src="/jaago-bg-watermark.png"
            alt=""
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            {/* Main Hero Brand Heading */}
            <div className="jaago-hero-animate relative inline-block">
              <span className="mb-2 block font-serif text-xs font-bold tracking-widest text-[#C89B3C] uppercase sm:text-sm">
                Jaago Teaching Portal
              </span>
              <h1
                id="portal-heading"
                className="jaago-hero-title text-7xl sm:text-8xl md:text-9xl lg:text-[10rem] xl:text-[11rem]"
              >
                JAAGO
              </h1>
              <div className="jaago-hero-bar mx-auto mt-4 w-20 sm:mt-5 sm:w-28 md:w-36 lg:w-48" />
            </div>

            {/* Tagline / Subtitle */}
            <p className="jaago-hero-animate jaago-hero-animate-delay-1 mx-auto mt-6 max-w-3xl font-serif text-lg font-bold tracking-tight text-[#0F4D33] sm:mt-8 sm:text-2xl lg:text-3xl">
              Empowering Grassroots Education Through Community Mentorship
            </p>

            {/* Subtitle / Lead Paragraph */}
            <p className="jaago-hero-animate jaago-hero-animate-delay-2 mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[oklch(0.45_0.03_130)] sm:text-base lg:text-lg">
              The Jaago Teaching Portal connects students, volunteer educators, and academic
              administrators in one synchronized ecosystem for high-impact grassroots learning.
            </p>

            {/* Feature Highlights with subtle micro-interactions */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-[oklch(0.28_0.04_150)] sm:mt-10 sm:gap-3">
              <div className="jaago-pill-animate inline-flex items-center gap-2 rounded-xl border border-[oklch(0.89_0.022_85)] bg-white/90 px-3 py-2 shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[oklch(0.38_0.11_155_/_0.3)] hover:shadow-xs sm:px-3.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[oklch(0.38_0.11_155)] sm:h-4 sm:w-4" />
                <span>Live Attendance</span>
              </div>
              <div className="jaago-pill-animate inline-flex items-center gap-2 rounded-xl border border-[oklch(0.89_0.022_85)] bg-white/90 px-3 py-2 shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[oklch(0.38_0.11_155_/_0.3)] hover:shadow-xs sm:px-3.5">
                <BookOpen className="h-3.5 w-3.5 text-[oklch(0.38_0.11_155)] sm:h-4 sm:w-4" />
                <span>Class Tracking</span>
              </div>
              <div className="jaago-pill-animate inline-flex items-center gap-2 rounded-xl border border-[oklch(0.89_0.022_85)] bg-white/90 px-3 py-2 shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[oklch(0.74_0.14_78_/_0.4)] hover:shadow-xs sm:px-3.5">
                <Award className="h-3.5 w-3.5 text-[oklch(0.74_0.14_78)] sm:h-4 sm:w-4" />
                <span>Gamified XP</span>
              </div>
              <div className="jaago-pill-animate inline-flex items-center gap-2 rounded-xl border border-[oklch(0.89_0.022_85)] bg-white/90 px-3 py-2 shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[oklch(0.38_0.11_155_/_0.3)] hover:shadow-xs sm:px-3.5">
                <CalendarCheck className="h-3.5 w-3.5 text-[oklch(0.38_0.11_155)] sm:h-4 sm:w-4" />
                <span>Duty Rostering</span>
              </div>
            </div>

            {/* Quick Hero CTAs */}
            <div className="jaago-hero-animate jaago-hero-animate-delay-4 mt-10 flex flex-col items-center justify-center gap-3 sm:mt-12 sm:flex-row sm:gap-4">
              <a
                href="#roles"
                className="jaago-btn-primary w-full rounded-xl px-7 py-3 text-sm font-semibold shadow-md transition-all duration-200 sm:w-auto sm:py-3.5 sm:text-base"
              >
                Access Portals <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#about"
                className="jaago-btn-secondary w-full rounded-xl px-7 py-3 text-sm font-semibold shadow-2xs transition-all duration-200 sm:w-auto sm:py-3.5 sm:text-base"
              >
                Learn About Our Mission
              </a>
            </div>
          </div>
        </section>

        {/* Section divider */}
        <div className="jaago-section-divider" />

        {/* ═══════════════════════════════════════════════════
            FOUR ROLE ACCESS CARDS SECTION
            ═══════════════════════════════════════════════════ */}
        <section
          id="roles"
          className="scroll-mt-24 py-12 sm:py-16 lg:py-20"
          aria-label="Role Access Portals"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="jaago-section-animate text-center">
              <span className="text-xs font-bold tracking-widest text-[#C89B3C] uppercase">
                Choose Your Workspace
              </span>
              <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-[#0F4D33] sm:text-3xl lg:text-4xl">
                Dedicated Portals for Every Stakeholder
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-[oklch(0.48_0.03_130)]">
                Secure, role-based workflows tailored for students, volunteer teachers, attendance
                managers, and school administrators.
              </p>
            </div>

            <div
              className="portal-choice-grid mt-10 grid grid-cols-1 gap-5 sm:mt-12 sm:gap-6 md:grid-cols-2 lg:gap-8"
              aria-label="Portal access choices"
            >
              {portalChoices.map((choice) => {
                const Icon = choice.icon;
                const isForest = choice.theme === "forest" || choice.theme === "emerald";
                const themeClass = isForest ? "forest" : "gold";
                return (
                  <article
                    key={choice.title}
                    className={`portal-choice jaago-card-animate jaago-portal-card jaago-portal-card--${themeClass} group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[oklch(0.89_0.022_85)] bg-white/95 p-5 shadow-sm backdrop-blur-xs sm:p-6 lg:p-8`}
                  >
                    {/* Top Accent Strip — animated on hover */}
                    <div
                      className={`jaago-portal-accent absolute top-0 right-0 left-0 h-1 ${
                        isForest
                          ? "bg-gradient-to-r from-[#0F4D33] via-[oklch(0.42_0.12_155)] to-[oklch(0.48_0.12_155)]"
                          : "bg-gradient-to-r from-[#C89B3C] via-[oklch(0.78_0.15_80)] to-[oklch(0.82_0.16_80)]"
                      }`}
                    />

                    <div>
                      {/* Icon & Category Tag */}
                      <div className="flex items-center justify-between">
                        <div
                          className={`jaago-portal-icon jaago-portal-icon--${themeClass} flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs sm:h-14 sm:w-14 ${
                            isForest
                              ? "bg-[oklch(0.92_0.08_145)] text-[#0F4D33]"
                              : "bg-[oklch(0.94_0.06_82)] text-[oklch(0.35_0.09_75)]"
                          }`}
                        >
                          <Icon
                            className="h-6 w-6 sm:h-7 sm:w-7"
                            strokeWidth={2.2}
                          />
                        </div>
                        <span className="jaago-portal-tag rounded-full bg-[oklch(0.96_0.015_88)] px-2.5 py-1 text-[0.68rem] font-semibold text-[oklch(0.48_0.03_130)] sm:px-3">
                          {choice.tag}
                        </span>
                      </div>

                      {/* Title & Description */}
                      <h3 className={`jaago-portal-title jaago-portal-title--${themeClass} mt-5 font-serif text-xl font-bold text-[#0F4D33] sm:mt-6 sm:text-2xl`}>
                        {choice.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[oklch(0.48_0.03_130)] sm:mt-3">
                        {choice.description}
                      </p>

                      {/* Highlights list — staggered on hover */}
                      <ul className={`jaago-portal-divider jaago-portal-divider--${themeClass} mt-4 space-y-2 border-t border-[oklch(0.94_0.015_88)] pt-4 text-xs text-[oklch(0.35_0.04_150)] sm:mt-5`}>
                        {choice.highlights.map((item) => (
                          <li key={item} className="jaago-portal-highlight flex items-center gap-2">
                            <CheckCircle2
                              className={`jaago-portal-highlight-icon h-3.5 w-3.5 shrink-0 ${
                                isForest
                                  ? "text-[oklch(0.38_0.11_155)]"
                                  : "text-[#C89B3C]"
                              }`}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className={`jaago-portal-divider jaago-portal-divider--${themeClass} mt-6 border-t border-[oklch(0.92_0.015_88)] pt-5 sm:mt-8 sm:pt-6`}>
                      <Link
                        to={choice.to}
                        className={`jaago-portal-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:py-3 ${
                          isForest
                            ? "bg-[#0F4D33] text-white shadow-xs focus-visible:ring-[oklch(0.38_0.11_155)]"
                            : "bg-[#C89B3C] text-[oklch(0.18_0.04_70)] shadow-xs focus-visible:ring-[oklch(0.74_0.14_78)]"
                        }`}
                      >
                        {choice.action}
                        <ArrowRight className="jaago-portal-btn-arrow h-4 w-4" />
                      </Link>

                      {/* Secondary Links */}
                      {choice.links.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs sm:mt-4">
                          {choice.links.map((link) => (
                            <Link
                              key={link.to}
                              to={link.to}
                              className="jaago-portal-link font-medium text-[oklch(0.48_0.03_130)] transition-colors hover:text-[oklch(0.38_0.11_155)]"
                            >
                              {link.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section divider */}
        <div className="jaago-section-divider" />

        {/* ═══════════════════════════════════════════════════
            ABOUT US SECTION
            ═══════════════════════════════════════════════════ */}
        <section
          id="about"
          className="portal-about scroll-mt-24 py-14 sm:py-20 lg:py-24"
          aria-labelledby="about-heading"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="jaago-section-animate jaago-about-card relative overflow-hidden rounded-3xl border border-[oklch(0.89_0.022_85)] bg-white/95 p-6 shadow-md backdrop-blur-md sm:p-10 lg:p-12">
              {/* Top Accent Gradient Bar */}
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-[#0F4D33] via-[#C89B3C] to-[#0F4D33]" />

              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                {/* Emblem / Visual Identity Column */}
                <div className="flex flex-col items-center text-center lg:col-span-4">
                  <div className="jaago-emblem-float relative flex aspect-square w-40 items-center justify-center rounded-3xl border-2 border-[oklch(0.74_0.14_78_/_0.3)] bg-gradient-to-br from-[#fdfbf7] via-white to-[#f7f2ea] p-6 shadow-md sm:w-48 lg:w-52">
                    <img
                      src="/jaago-attendance-logo.jpeg"
                      alt="Jaago Emblem — Uddhare Daatmanatmanam"
                      className="h-full w-full object-contain drop-shadow-xs"
                    />
                  </div>

                  {/* Institutional Badge */}
                  <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[oklch(0.74_0.14_78_/_0.4)] bg-[oklch(0.96_0.04_85)] px-3.5 py-1 text-xs font-bold tracking-wider text-[#8F6515] uppercase">
                    Non-Profit Initiative
                  </div>

                  {/* Motto */}
                  <p className="mt-2.5 font-serif text-sm font-semibold text-[#0F4D33]">
                    उद्धरेदात्मानमात्मानम्
                  </p>
                  <p className="text-xs text-[oklch(0.48_0.03_130)]">
                    Uddhare Daatmanatmanam — Elevate the self through the self
                  </p>
                </div>

                {/* About Content & Educational Purpose */}
                <div className="lg:col-span-8">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#bcf0da] bg-[#edfbf3] px-3.5 py-1 text-xs font-bold text-[#0F4D33]">
                    <HeartHandshake className="h-3.5 w-3.5 text-[#0F4D33]" /> Our Mission & Purpose
                  </div>
                  <h2
                    id="about-heading"
                    className="mt-3.5 font-serif text-2xl font-bold tracking-tight text-[#0F4D33] sm:text-3xl lg:text-4xl"
                  >
                    Bridging Opportunity Through Education
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[oklch(0.42_0.03_130)] sm:text-base">
                    <strong>Jaago</strong> is a community-driven initiative dedicated to making quality education
                    accessible for every young learner, regardless of socio-economic background. By connecting
                    dedicated volunteer mentors with eager students, Jaago creates an encouraging classroom
                    environment rooted in care, consistency, and academic empowerment.
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[oklch(0.42_0.03_130)] sm:text-base">
                    From classroom lessons and interactive homework checking to timed attendance monitoring
                    and student XP milestones, the <strong>Jaago Teaching Portal</strong> provides the digital
                    backbone that keeps educators, students, and coordinators aligned every single school day.
                  </p>

                  {/* 3 Strategic Operational Pillars */}
                  <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="group rounded-2xl border border-[oklch(0.89_0.022_85)] bg-[#fdfbf7] p-4.5 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[#0F4D33]/40 hover:bg-white hover:shadow-md">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edfbf3] text-[#0F4D33] transition-colors group-hover:bg-[#0F4D33] group-hover:text-white">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="mt-3 text-sm font-bold text-[#0F4D33]">
                        Daily Mentorship
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[oklch(0.48_0.03_130)]">
                        Volunteer-led teaching and structured lesson guidance from kindergarten through Class 10.
                      </p>
                    </div>

                    <div className="group rounded-2xl border border-[oklch(0.89_0.022_85)] bg-[#fdfbf7] p-4.5 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[#C89B3C]/50 hover:bg-white hover:shadow-md">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fef9ed] text-[#8F6515] transition-colors group-hover:bg-[#C89B3C] group-hover:text-white">
                        <Award className="h-5 w-5" />
                      </div>
                      <div className="mt-3 text-sm font-bold text-[#8F6515]">
                        Continuous Growth
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[oklch(0.48_0.03_130)]">
                        Daily homework checking and gamified XP rewards that celebrate persistence and effort.
                      </p>
                    </div>

                    <div className="group rounded-2xl border border-[oklch(0.89_0.022_85)] bg-[#fdfbf7] p-4.5 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[#0F4D33]/40 hover:bg-white hover:shadow-md">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edfbf3] text-[#0F4D33] transition-colors group-hover:bg-[#0F4D33] group-hover:text-white">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div className="mt-3 text-sm font-bold text-[#0F4D33]">
                        Accountability
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[oklch(0.48_0.03_130)]">
                        Timed attendance sessions, substitution rosters, and transparent operations tracking.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section divider */}
        <div className="jaago-section-divider" />

        {/* ═══════════════════════════════════════════════════
            MEET OUR DEVELOPERS SECTION
            ═══════════════════════════════════════════════════ */}
        <section
          id="developers"
          className="portal-developers scroll-mt-24 py-14 sm:py-20 lg:py-24"
          aria-labelledby="developers-heading"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="jaago-section-animate text-center">
              <span className="text-xs font-bold tracking-widest text-[#0F4D33] uppercase">
                The Engineering Team
              </span>
              <h2
                id="developers-heading"
                className="mt-2 font-serif text-2xl font-bold tracking-tight text-[#0F4D33] sm:text-3xl lg:text-4xl"
              >
                Meet Our Developers
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[oklch(0.48_0.03_130)]">
                The core developers dedicated to building, refining, and maintaining the Jaago Teaching Portal.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:mt-12 sm:gap-8 md:grid-cols-3">
              {developers.map((dev) => (
                <article
                  key={dev.name}
                  className="jaago-dev-card jaago-dev-animate group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[oklch(0.89_0.022_85)] bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:border-[#0F4D33]/40 hover:shadow-xl sm:p-7"
                >
                  {/* Top Gradient Highlight */}
                  <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#0F4D33] via-[#C89B3C] to-[#0F4D33] transition-all duration-300 group-hover:h-1.5" />

                  <div>
                    {/* Initials Avatar */}
                    <div
                      className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[oklch(0.74_0.14_78_/_0.4)] bg-gradient-to-br from-[#edfbf3] via-white to-[#fef9ed] font-serif text-xl font-bold text-[#0F4D33] shadow-inner transition-transform duration-300 group-hover:scale-105 sm:h-20 sm:w-20 sm:text-2xl"
                      aria-label={`${dev.name} profile`}
                    >
                      {dev.initials}
                    </div>

                    {/* Developer Name & Role */}
                    <div className="mt-5 text-center sm:mt-6">
                      <h3 className="font-serif text-lg font-bold text-[#0F4D33] sm:text-xl">
                        {dev.name}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-[#0F4D33]">
                        {dev.role}
                      </p>
                      <span className="mt-2 inline-block rounded-md border border-[#e3d9c7] bg-[#fbf9f4] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#596a60]">
                        {dev.badge}
                      </span>
                    </div>

                    {/* Bio */}
                    <p className="mt-4 text-center text-xs leading-relaxed text-[oklch(0.48_0.03_130)]">
                      {dev.bio}
                    </p>
                  </div>

                  {/* LinkedIn Action */}
                  <div className="mt-6 border-t border-[oklch(0.92_0.015_88)] pt-4 text-center sm:mt-8">
                    <a
                      href={dev.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Connect with ${dev.name} on LinkedIn`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[oklch(0.89_0.022_85)] bg-[oklch(0.985_0.015_88)] px-4 py-2.5 text-xs font-semibold text-[oklch(0.28_0.04_150)] transition-all duration-200 hover:border-[#0F4D33] hover:bg-[#0F4D33] hover:text-white active:scale-95"
                    >
                      <Linkedin className="h-3.5 w-3.5" aria-hidden="true" /> Connect on LinkedIn
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ═══════════════════════════════════════════════════
          INSTITUTIONAL FOOTER
          ═══════════════════════════════════════════════════ */}
      <footer className="border-t border-[oklch(0.89_0.022_85)] bg-white py-10 text-[oklch(0.48_0.03_130)] sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
            {/* Col 1: Brand Info */}
            <div className="sm:col-span-2">
              <div className="flex items-center gap-3">
                <img
                  src="/jaago-attendance-logo.jpeg"
                  alt="Jaago"
                  className="h-10 w-10 rounded-lg border border-[oklch(0.89_0.022_85)] p-0.5"
                />
                <div>
                  <h4 className="font-serif text-base font-bold text-[#0F4D33] sm:text-lg">
                    JAAGO TEACHING PORTAL
                  </h4>
                  <p className="text-xs text-[oklch(0.48_0.03_130)]">
                    Empowering learners, one classroom at a time.
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-md text-xs leading-relaxed text-[oklch(0.48_0.03_130)]">
                A non-profit educational operations platform designed to organize, track, and
                celebrate grassroots educational impact through structured volunteer mentoring.
              </p>
            </div>

            {/* Col 2: Fast Portals */}
            <div>
              <h5 className="font-serif text-xs font-bold tracking-wider text-[#0F4D33] uppercase">
                Portals
              </h5>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <Link to="/student/signup" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Student Registration
                  </Link>
                </li>
                <li>
                  <Link to="/teacher/signup" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Volunteer Join
                  </Link>
                </li>
                <li>
                  <Link to="/teacher/signin" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Volunteer Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/admin1/signin" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Admin 1 Attendance
                  </Link>
                </li>
                <li>
                  <Link to="/admin2/signin" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Admin 2 Operations
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Resources */}
            <div>
              <h5 className="font-serif text-xs font-bold tracking-wider text-[#0F4D33] uppercase">
                Help & Access
              </h5>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <Link
                    to="/volunteer/request-access"
                    className="transition-colors hover:text-[oklch(0.38_0.11_155)]"
                  >
                    Re-access Request
                  </Link>
                </li>
                <li>
                  <Link to="/admin1/forgot-password" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Admin 1 Recovery
                  </Link>
                </li>
                <li>
                  <Link to="/admin2/forgot-password" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Admin 2 Recovery
                  </Link>
                </li>
                <li>
                  <Link to="/teacher/forgot-password" className="transition-colors hover:text-[oklch(0.38_0.11_155)]">
                    Teacher Recovery
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between border-t border-[oklch(0.92_0.015_88)] pt-6 sm:flex-row">
            <p className="text-center text-xs text-[oklch(0.48_0.03_130)] sm:text-left">
              © {new Date().getFullYear()} Jaago Teaching Portal. Built by Dibyaranjan Sahu, Hitesh
              Kumar Satpathy & Omm Prasad Sahoo.
            </p>
            <div className="mt-3 flex items-center gap-2 sm:mt-0">
              <span className="inline-block h-2 w-2 rounded-full bg-[oklch(0.38_0.11_155)]" />
              <span className="text-xs font-medium text-[oklch(0.38_0.11_155)]">
                Portal Systems Operational
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
