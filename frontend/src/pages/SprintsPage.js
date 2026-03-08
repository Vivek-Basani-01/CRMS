import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  API_URL, 
  authHeaders, 
  formatDate,
  formatCurrency,
} from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Zap,
  Calendar,
  Phone,
  CheckCircle,
  RefreshCw,
  MessageSquare,
  Building2,
  TrendingUp,
} from "lucide-react";

export default function SprintsPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [sprints, setSprints] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedSprint, setSelectedSprint] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [newSprint, setNewSprint] = useState({
    lead_id: "",
    start_date: "",
    end_date: "",
  });

  const [editData, setEditData] = useState({
    status: "",
    appointments_confirmed: 0,
    calls_handled: 0,
    rescheduled: 0,
    feedback_collected: 0,
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sprintsRes, leadsRes] = await Promise.all([
        fetch(`${API_URL}/sprints`, { headers: authHeaders() }),
        fetch(`${API_URL}/leads`, { headers: authHeaders() }),
      ]);

      if (!sprintsRes.ok || !leadsRes.ok) throw new Error("Failed to fetch data");

      const [sprintsData, leadsData] = await Promise.all([
        sprintsRes.json(),
        leadsRes.json(),
      ]);

      setSprints(sprintsData);
      setLeads(leadsData.filter(l => 
        ["sprint_offered", "pitch_delivered"].includes(l.status)
      ));
    } catch (error) {
      toast.error("Failed to load sprints");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSprint = async () => {
    if (!newSprint.lead_id || !newSprint.start_date || !newSprint.end_date) {
      toast.error("Please fill all fields");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/sprints`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(newSprint),
      });

      if (!response.ok) throw new Error("Failed to create sprint");

      toast.success("Sprint created successfully! +20 points");
      setDialogOpen(false);
      setNewSprint({ lead_id: "", start_date: "", end_date: "" });
      fetchData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSprint = async () => {
    if (!selectedSprint) return;

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/sprints/${selectedSprint.id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(editData),
      });

      if (!response.ok) throw new Error("Failed to update sprint");

      toast.success("Sprint updated successfully");
      setEditDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const openEditDialog = (sprint) => {
    setSelectedSprint(sprint);
    setEditData({
      status: sprint.status,
      appointments_confirmed: sprint.appointments_confirmed,
      calls_handled: sprint.calls_handled,
      rescheduled: sprint.rescheduled,
      feedback_collected: sprint.feedback_collected,
      notes: sprint.notes || "",
    });
    setEditDialogOpen(true);
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "active": return "bg-blue-50 text-blue-700 border border-blue-100";
      case "completed": return "bg-emerald-50 text-emerald-700 border border-emerald-100";
      case "cancelled": return "bg-red-50 text-red-700 border border-red-100";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  const getSprintProgress = (sprint) => {
    const start = new Date(sprint.start_date);
    const end = new Date(sprint.end_date);
    const now = new Date();
    
    if (now < start) return 0;
    if (now > end) return 100;
    
    const total = end - start;
    const elapsed = now - start;
    return Math.round((elapsed / total) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeSprints = sprints.filter(s => s.status === "active");
  const completedSprints = sprints.filter(s => s.status === "completed");

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="sprints-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Sprint Tracking
          </h1>
          <p className="text-slate-500 mt-1">15-day trial management</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary" data-testid="new-sprint-btn">
              <Plus className="h-4 w-4 mr-2" />
              Start Sprint
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start New Sprint</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Select Clinic</Label>
                <Select 
                  value={newSprint.lead_id}
                  onValueChange={(v) => setNewSprint(prev => ({ ...prev, lead_id: v }))}
                >
                  <SelectTrigger data-testid="sprint-lead-select">
                    <SelectValue placeholder="Select a clinic" />
                  </SelectTrigger>
                  <SelectContent>
                    {leads.map((lead) => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.clinic_name} - {lead.doctor_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {leads.length === 0 && (
                  <p className="text-xs text-slate-500">
                    No eligible leads. Leads must be in "Pitch Delivered" or "Sprint Offered" status.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={newSprint.start_date}
                    onChange={(e) => setNewSprint(prev => ({ ...prev, start_date: e.target.value }))}
                    className="form-input"
                    data-testid="sprint-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={newSprint.end_date}
                    onChange={(e) => setNewSprint(prev => ({ ...prev, end_date: e.target.value }))}
                    className="form-input"
                    data-testid="sprint-end-date"
                  />
                </div>
              </div>
              <Button 
                onClick={handleCreateSprint}
                className="w-full btn-primary"
                disabled={saving || leads.length === 0}
                data-testid="create-sprint-btn"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Start Sprint (+20 pts)
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Zap className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeSprints.length}</p>
              <p className="text-sm text-slate-500">Active</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{completedSprints.length}</p>
              <p className="text-sm text-slate-500">Completed</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <Phone className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {sprints.reduce((acc, s) => acc + s.calls_handled, 0)}
              </p>
              <p className="text-sm text-slate-500">Total Calls</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-lg">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {sprints.length > 0 
                  ? Math.round((completedSprints.length / sprints.length) * 100)
                  : 0}%
              </p>
              <p className="text-sm text-slate-500">Completion</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Sprint Cards */}
      {sprints.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Zap className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No sprints yet</h3>
            <p className="text-slate-500 mb-4">Start your first 15-day sprint trial</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sprints.map((sprint) => (
            <Card 
              key={sprint.id}
              className="hover:shadow-md transition-all cursor-pointer"
              onClick={() => openEditDialog(sprint)}
              data-testid={`sprint-card-${sprint.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{sprint.clinic_name}</h3>
                    <p className="text-sm text-slate-500">{sprint.rep_name}</p>
                  </div>
                  <Badge className={getStatusBadgeClass(sprint.status)}>
                    {sprint.status}
                  </Badge>
                </div>

                {sprint.status === "active" && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span>Progress</span>
                      <span>{getSprintProgress(sprint)}%</span>
                    </div>
                    <Progress value={getSprintProgress(sprint)} className="h-2" />
                  </div>
                )}

                <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDate(sprint.start_date)} - {formatDate(sprint.end_date)}</span>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100">
                  <div className="text-center">
                    <p className="text-lg font-semibold text-slate-900">{sprint.appointments_confirmed}</p>
                    <p className="text-xs text-slate-500">Appts</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-slate-900">{sprint.calls_handled}</p>
                    <p className="text-xs text-slate-500">Calls</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-slate-900">{sprint.rescheduled}</p>
                    <p className="text-xs text-slate-500">Resch</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-semibold text-slate-900">{sprint.feedback_collected}</p>
                    <p className="text-xs text-slate-500">Fdbk</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Sprint Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Sprint</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select 
                value={editData.status}
                onValueChange={(v) => setEditData(prev => ({ ...prev, status: v }))}
              >
                <SelectTrigger data-testid="edit-sprint-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Appointments Confirmed</Label>
                <Input
                  type="number"
                  value={editData.appointments_confirmed}
                  onChange={(e) => setEditData(prev => ({ ...prev, appointments_confirmed: parseInt(e.target.value) || 0 }))}
                  className="form-input"
                  data-testid="edit-appointments"
                />
              </div>
              <div className="space-y-2">
                <Label>Calls Handled</Label>
                <Input
                  type="number"
                  value={editData.calls_handled}
                  onChange={(e) => setEditData(prev => ({ ...prev, calls_handled: parseInt(e.target.value) || 0 }))}
                  className="form-input"
                  data-testid="edit-calls"
                />
              </div>
              <div className="space-y-2">
                <Label>Rescheduled</Label>
                <Input
                  type="number"
                  value={editData.rescheduled}
                  onChange={(e) => setEditData(prev => ({ ...prev, rescheduled: parseInt(e.target.value) || 0 }))}
                  className="form-input"
                  data-testid="edit-rescheduled"
                />
              </div>
              <div className="space-y-2">
                <Label>Feedback Collected</Label>
                <Input
                  type="number"
                  value={editData.feedback_collected}
                  onChange={(e) => setEditData(prev => ({ ...prev, feedback_collected: parseInt(e.target.value) || 0 }))}
                  className="form-input"
                  data-testid="edit-feedback"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={editData.notes}
                onChange={(e) => setEditData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Add sprint notes..."
                className="form-input"
                data-testid="edit-notes"
              />
            </div>

            <Button 
              onClick={handleUpdateSprint}
              className="w-full btn-primary"
              disabled={saving}
              data-testid="save-sprint-btn"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Update Sprint"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
