import React, { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import { cn } from "../../lib/utils";

export default function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();

  const handleAddLead = () => {
    navigate("/leads/new");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <main
        className={cn(
          "min-h-screen transition-all duration-300 pb-20 md:pb-0",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-64"
        )}
        data-testid="main-content"
      >
        <Outlet />
      </main>

      <MobileNav onAddLead={handleAddLead} />
    </div>
  );
}
