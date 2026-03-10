import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";
import {
  LayoutDashboard,
  Users,
  Kanban,
  Zap,
  Trophy,
  Plus,
  TrendingUp,
} from "lucide-react";

export default function MobileNav({ onAddLead }) {
  const { user, isAdmin } = useAuth();

  // Different nav items based on role
  const navItems = isAdmin
    ? [
        { to: "/dashboard", icon: LayoutDashboard, label: "Home" },
        { to: "/leads", icon: Users, label: "Leads" },
        { to: "/pipeline", icon: Kanban, label: "Pipeline" },
        { to: "/sprints", icon: Zap, label: "Sprints" },
        { to: "/leaderboard", icon: Trophy, label: "Rank" },
      ]
    : [
        { to: "/dashboard", icon: LayoutDashboard, label: "Home" },
        { to: "/my-performance", icon: TrendingUp, label: "My Stats" },
        { to: "/pipeline", icon: Kanban, label: "Pipeline" },
        { to: "/sprints", icon: Zap, label: "Sprints" },
        { to: "/leaderboard", icon: Trophy, label: "Rank" },
      ];

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 h-16 bg-white/90 backdrop-blur-lg border-t border-slate-200 z-50 mobile-only"
      data-testid="mobile-nav"
    >
      <div className="flex items-center justify-around h-full px-2">
        {navItems.map((item, index) => (
          <React.Fragment key={item.to}>
            {index === 2 && (
              <button
                onClick={onAddLead}
                className="w-12 h-12 -mt-6 bg-primary rounded-full flex items-center justify-center text-white shadow-lg hover:bg-primary/90 active:scale-95 transition-all"
                data-testid="mobile-add-lead-btn"
              >
                <Plus size={24} />
              </button>
            )}
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn("mobile-nav-item", isActive && "active")
              }
              data-testid={`mobile-nav-${item.label.toLowerCase()}`}
            >
              <item.icon size={20} />
              <span className="text-xs mt-0.5">{item.label}</span>
            </NavLink>
          </React.Fragment>
        ))}
      </div>
    </nav>
  );
}
