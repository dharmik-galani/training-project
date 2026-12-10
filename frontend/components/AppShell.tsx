"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Compass,
  FilePlus2,
  Home,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  UserCircle,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { MobileQrButton } from "@/components/ui/MobileQrModal";
import { apiFetch } from "@/lib/api";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: "Workspace" | "Intelligence" | "Governance";
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Executive Home", href: "/dashboard", icon: Home, section: "Workspace" },
  { label: "My Learning", href: "/learning", icon: BookOpen, section: "Workspace" },
  { label: "Course Catalog", href: "/recommendations", icon: Compass, section: "Workspace" },
  { label: "Profile & Cadre", href: "/profile", icon: UserCircle, section: "Workspace" },
  { label: "Skill Gap Matrix", href: "/skills", icon: Target, section: "Intelligence" },
  { label: "Assessments", href: "/assessments", icon: Award, section: "Intelligence" },
  { label: "AI Quiz Generator", href: "/assessments/generate", icon: FilePlus2, section: "Intelligence" },
  { label: "AI Mentor", href: "/ai-mentor", icon: Bot, section: "Intelligence" },
  { label: "Future Skills", href: "/predictions", icon: TrendingUp, section: "Intelligence" },
  {
    label: "Admin Analytics",
    href: "/admin",
    icon: BarChart3,
    section: "Governance",
    roles: ["department_admin", "training_admin", "super_admin"],
  },
  {
    label: "Super Admin",
    href: "/admin/super",
    icon: ShieldCheck,
    section: "Governance",
    roles: ["super_admin"],
  },
];

const SECTIONS: Array<NavItem["section"]> = ["Workspace", "Intelligence", "Governance"];

export function AppShell({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const { user, loading, logout, darkMode, toggleDarkMode } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (user) {
      apiFetch<{ notifications: any[] }>("/api/notifications")
        .then((res) => setNotifications(res.notifications || []))
        .catch(() => {});
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#16325b] border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            Loading ALGOX Skill Intelligence Workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="algox-card rounded-2xl max-w-md w-full p-8 text-center">
          <ShieldCheck className="w-12 h-12 text-amber-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold mb-2">Role Authorization Required</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Your current role ({user.role_name}) does not have permission to access this module.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#16325b] text-white text-sm font-semibold hover:bg-[#1e4278]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role)
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const isNavActive = (item: NavItem) =>
    pathname === item.href ||
    (item.href !== "/dashboard" &&
      item.href !== "/admin" &&
      item.href !== "/assessments" &&
      pathname.startsWith(item.href));

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/recommendations?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const initials = user.full_name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Light Corporate Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-68 shrink-0 bg-[var(--bg-card)] border-r border-[var(--border-subtle)] px-4 py-5 justify-between sticky top-0 h-screen">
        <div className="space-y-6 overflow-y-auto pr-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#16325b] to-[#1d4ed8] flex items-center justify-center text-white font-bold algox-bevel-badge">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-lg tracking-tight leading-none">ALGOX</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-secondary)] mt-1">
                Skill Intelligence
              </div>
            </div>
          </Link>

          <nav className="space-y-5">
            {SECTIONS.map((section) => {
              const items = visibleNav.filter((i) => i.section === section);
              if (items.length === 0) return null;
              return (
                <div key={section} className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    {section}
                  </div>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? "bg-[#eef4ff] dark:bg-blue-950/60 text-[#1d4ed8] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-2xs font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 space-y-3 border-t border-[var(--border-subtle)]">
          <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-4">
            <div className="flex items-center gap-2 text-[#16325b] dark:text-blue-300 font-semibold text-xs mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Continuous Growth</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Re-evaluate competencies after each module to track verified gap reduction.
            </p>
          </div>
          <Link
            href="/"
            className="block text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[#1d4ed8] transition"
          >
            View Public Overview
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--bg-card)] text-[var(--text-primary)] h-full p-5 flex flex-col justify-between z-10 overflow-y-auto border-r border-[var(--border-subtle)]">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-bold text-lg">ALGOX</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)]"
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        active
                          ? "bg-[#eef4ff] text-[#1d4ed8] font-semibold"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Corporate Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] algox-glass px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses, skills, or iGOT/NSSTA modules..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[var(--bg-subtle)] border border-transparent focus:border-[#1d4ed8] focus:bg-[var(--bg-card)] outline-none transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user.is_demo_account && (
              <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border border-amber-200/80">
                Demo Mode ({user.role_name})
              </span>
            )}

            <MobileQrButton compact />

            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition"
              title="Toggle theme"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setShowNotifs((v) => !v)}
                className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 algox-card rounded-2xl p-4 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">Notifications</span>
                    <button
                      onClick={() => setShowNotifs(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)] py-3">No notifications yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.link || "/dashboard"}
                          onClick={async () => {
                            setShowNotifs(false);
                            if (!n.is_read) {
                              await apiFetch(`/api/notifications/${n.id}/read`, { method: "PUT" }).catch(() => {});
                              setNotifications((prev) =>
                                prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
                              );
                            }
                          }}
                          className={`block p-2.5 rounded-xl text-xs border transition ${
                            n.is_read
                              ? "border-[var(--border-subtle)] opacity-75"
                              : "border-blue-200 bg-blue-50/60 dark:bg-blue-950/30"
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="text-[var(--text-secondary)] mt-0.5">{n.message}</div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              href="/profile"
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-[var(--bg-subtle)] transition"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#16325b] to-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center shadow-xs">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold leading-tight">{user.full_name}</div>
                <div className="text-[11px] text-[var(--text-secondary)] leading-tight">
                  {user.designation_title || user.role_name}
                </div>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 transition"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
