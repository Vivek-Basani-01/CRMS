import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  API_URL, 
  authHeaders, 
  PIPELINE_STAGES,
  getStatusLabel,
} from "../lib/utils";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { ScrollArea, ScrollBar } from "../components/ui/scroll-area";
import { toast } from "sonner";
import {
  Loader2,
  User,
  Building2,
  GripVertical,
  ChevronRight,
} from "lucide-react";

export default function PipelinePage() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedLead, setDraggedLead] = useState(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const response = await fetch(`${API_URL}/leads`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Failed to fetch leads");
      const data = await response.json();
      setLeads(data);
    } catch (error) {
      toast.error("Failed to load pipeline");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (e, lead) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = "move";
    e.target.classList.add("dragging");
  };

  const handleDragEnd = (e) => {
    e.target.classList.remove("dragging");
    setDraggedLead(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add("drag-over");
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove("drag-over");
  };

  const handleDrop = async (e, newStatus) => {
    e.preventDefault();
    e.currentTarget.classList.remove("drag-over");

    if (!draggedLead || draggedLead.status === newStatus) return;

    try {
      const response = await fetch(`${API_URL}/leads/${draggedLead.id}/status?status=${newStatus}`, {
        method: "PATCH",
        headers: authHeaders(),
      });

      if (!response.ok) throw new Error("Failed to update status");

      toast.success(`Moved to ${getStatusLabel(newStatus)}`);
      
      // Update local state
      setLeads(prev => prev.map(lead => 
        lead.id === draggedLead.id ? { ...lead, status: newStatus } : lead
      ));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const getLeadsByStatus = (status) => {
    return leads.filter(lead => lead.status === status);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col" data-testid="pipeline-page">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-slate-200 bg-white">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          Sales Pipeline
        </h1>
        <p className="text-slate-500 mt-1">Drag and drop leads between stages</p>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-hidden p-4 md:p-6 bg-slate-50">
        <ScrollArea className="h-full w-full">
          <div className="kanban-scroll min-h-full">
            {PIPELINE_STAGES.map((stage) => {
              const stageLeads = getLeadsByStatus(stage.id);
              
              return (
                <div
                  key={stage.id}
                  className="kanban-column"
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, stage.id)}
                  data-testid={`pipeline-column-${stage.id}`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-3 px-1">
                    <h3 className="font-semibold text-slate-700 text-sm">
                      {stage.title}
                    </h3>
                    <Badge variant="secondary" className="text-xs">
                      {stageLeads.length}
                    </Badge>
                  </div>

                  {/* Cards */}
                  <div className="space-y-2 min-h-[200px]">
                    {stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead)}
                        onDragEnd={handleDragEnd}
                        className="kanban-card group"
                        onClick={() => navigate(`/leads/${lead.id}`)}
                        data-testid={`pipeline-card-${lead.id}`}
                      >
                        <div className="flex items-start gap-2">
                          <GripVertical className="h-4 w-4 text-slate-300 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <h4 className="font-medium text-slate-900 text-sm truncate">
                                {lead.clinic_name}
                              </h4>
                              <ChevronRight className="h-4 w-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                              <User className="h-3 w-3" />
                              {lead.doctor_name}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-xs text-slate-400">
                                {lead.specialization}
                              </span>
                              <span className="text-xs text-slate-400">
                                {lead.city}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {stageLeads.length === 0 && (
                      <div className="flex items-center justify-center h-24 border-2 border-dashed border-slate-200 rounded-lg">
                        <p className="text-xs text-slate-400">Drop leads here</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
}
