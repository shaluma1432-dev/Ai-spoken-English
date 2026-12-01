import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Compass,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Sparkles,
  SpellCheck,
  TrendingUp,
  UserCircle,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import SetupNotice from "./SetupNotice";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "AI Chat Practice", icon: MessageSquare },
  { to: "/speaking", label: "Speaking Practice", icon: Mic },
  { to: "/grammar", label: "Grammar Correction", icon: SpellCheck },
  { to: "/vocabulary", label: "Vocabulary Learning", icon: BookOpen },
  { to: "/topics", label: "Daily Topics", icon: Compass },
  { to: "/progress", label: "My Progress", icon: TrendingUp },
  { to: "/profile", label: "Profile & Account", icon: UserCircle },
];

export default function AppLayout({ children }) {
  const { profile, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const displayName =
    profile?.fullName || user?.displayName || user?.email?.split("@")[0] || "Learner";

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <NavLink
            to="/dashboard"
            className="brand-mark"
            style={{ color: "#ffffff" }}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="brand-icon">
              <Sparkles size={20} />
            </span>
            <span>AI Spoken English</span>
          </NavLink>
          <button
            className="btn-ghost btn-sm"
            style={{ color: "#fff", display: sidebarOpen ? "inline-flex" : "none" }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            marginTop: 18,
            padding: "12px 14px",
            borderRadius: 14,
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#fff" }}>
            {displayName}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 6,
              fontSize: "0.78rem",
              color: "#c7d2fe",
            }}
          >
            <span>{profile?.level || "Intermediate"}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Flame size={13} color="#fbbf24" />
              {profile?.streak || 1}d • {profile?.xp || 0} XP
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="nav-item"
            style={{
              width: "100%",
              background: "rgba(239, 68, 68, 0.14)",
              color: "#fecaca",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              cursor: "pointer",
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Open menu"
          >
            <Menu size={18} />
            Menu
          </button>
          <span style={{ fontWeight: 800, color: "var(--indigo-600)" }}>
            AI Spoken English
          </span>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <LogOut size={16} />
          </button>
        </header>

        <main className="page-content">
          <SetupNotice />
          {children}
        </main>
      </div>
    </div>
  );
}
