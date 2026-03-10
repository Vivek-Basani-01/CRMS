import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";
import {
  LayoutDashboard,
  Users,
  Kanban,
  Zap,
  CreditCard,
  Trophy,
  Bell,
  Building2,
  LogOut,
  Target,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  TrendingUp,
  Settings,
  UserPlus,
} from "lucide-react";
import { Button } from "../ui/button";

const LOGO_URL = "https://customer-assets.emergentagent.com/job_clinic-pipeline/artifacts/becmf9ab_V-04.png";

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "sales_rep", "operations"] },
    { to: "/war-room", icon: Target, label: "War Room", roles: ["admin"] },
    { to: "/revenue", icon: DollarSign, label: "Revenue Center", roles: ["admin"] },
    { to: "/targets", icon: Settings, label: "Target Manager", roles: ["admin"] },
    { to: "/users", icon: UserPlus, label: "User Management", roles: ["admin"] },
    { to: "/my-performance", icon: TrendingUp, label: "My Performance", roles: ["sales_rep"] },
    { to: "/leads", icon: Users, label: "Leads", roles: ["admin", "sales_rep"] },
    { to: "/pipeline", icon: Kanban, label: "Pipeline", roles: ["admin", "sales_rep"] },
    { to: "/sprints", icon: Zap, label: "Sprints", roles: ["admin", "sales_rep", "operations"] },
    { to: "/subscriptions", icon: CreditCard, label: "Subscriptions", roles: ["admin", "sales_rep"] },
    { to: "/leaderboard", icon: Trophy, label: "Leaderboard", roles: ["admin", "sales_rep"] },
    { to: "/alerts", icon: Bell, label: "Alerts", roles: ["admin", "sales_rep"] },
  ];

  const filteredNav = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full bg-white border-r border-slate-200 z-40 transition-all duration-300 desktop-only",
        collapsed ? "w-[72px]" : "w-64"
      )}
      data-testid="sidebar"
    >
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className={cn(
          "flex items-center gap-3 p-4 border-b border-slate-100",
          collapsed && "justify-center"
        )}>
          <img src={LOGO_URL} alt="Nyra" className="h-10 w-10" data-testid="sidebar-logo" />
          {!collapsed && (
            <div>
              <h1 className="font-bold text-slate-900 text-lg tracking-tight">Nyra</h1>
              <p className="text-xs text-slate-500">Sales Command</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {filteredNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "sidebar-link",
                  isActive && "active",
                  collapsed && "justify-center px-0"
                )
              }
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-slate-100">
          {!collapsed && (
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-semibold text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
            </div>
          )}
          
          <button
            onClick={handleLogout}
            className={cn(
              "sidebar-link text-red-500 hover:bg-red-50 hover:text-red-600 w-full",
              collapsed && "justify-center px-0"
            )}
            data-testid="logout-btn"
          >
            <LogOut size={20} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center hover:bg-slate-50 transition-colors"
          data-testid="sidebar-toggle"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>
    </aside>
  );
}
