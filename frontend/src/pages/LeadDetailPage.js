import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  API_URL, 
  authHeaders, 
  getStatusLabel, 
  getStatusColor,
  formatDate,
  formatDateTime,
  formatCurrency,
} from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowLeft,
  Loader2,
  Building2,
  User,
  Phone,
  MapPin,
  Calendar,
  Edit,
  Plus,
  Clock,
  MessageSquare,
  Target,
  Zap,
  CheckCircle,
} from "lucide-react";

const ACTIVITY_TYPES = [
  { value: "clinic_visit", label: "Clinic Visit", icon: Building2, points: 1 },
  { value: "doctor_meeting", label: "Doctor Meeting", icon: User, points: 3 },
  { value: "pitch_delivered", label: "Pitch Delivered", icon: Target, points: 5 },
  { value: "call", label: "Phone Call", icon: Phone, points: 0 },
  { value: "follow_up", label: "Follow Up", icon: Clock, points: 0 },
  { value: "note", label: "Note", icon: MessageSquare, points: 0 },
];

export default function LeadDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [newActivity, setNewActivity] = useState({
    activity_type: "clinic_visit",
    notes: "",
    next_follow_up: "",
  });
  const [savingActivity, setSavingActivity] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [leadRes, activitiesRes, sprintsRes] = await Promise.all([
        fetch(`${API_URL}/leads/${id}`, { headers: authHeaders() }),
        fetch(`${API_URL}/activities?lead_id=${id}`, { headers: authHeaders() }),
        fetch(`${API_URL}/sprints`, { headers: authHeaders() }),
      ]);

      if (!leadRes.ok) throw new Error("Failed to fetch lead");

      const [leadData, activitiesData, sprintsData] = await Promise.all([
        leadRes.json(),
        activitiesRes.json(),
        sprintsRes.json(),
      ]);

      setLead(leadData);
      setActivities(activitiesData);
      setSprints(sprintsData.filter(s => s.lead_id === id));
    } catch (error) {
      toast.error("Failed to load lead details");
      navigate("/leads");
    } finally {
      setLoading(false);
    }
  };

  const handleLogActivity = async () => {
    setSavingActivity(true);
    try {
      const response = await fetch(`${API_URL}/activities`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          lead_id: id,
          ...newActivity,
        }),
      });

      if (!response.ok) throw new Error("Failed to log activity");

      toast.success("Activity logged successfully");
      setActivityDialogOpen(false);
      setNewActivity({ activity_type: "clinic_visit", notes: "", next_follow_up: "" });
      fetchData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSavingActivity(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!lead) return null;

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="lead-detail-page">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate("/leads")}
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {lead.clinic_name}
            </h1>
            <p className="text-slate-500 flex items-center gap-1 mt-1">
              <User className="h-4 w-4" />
              {lead.doctor_name} • {lead.specialization}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={activityDialogOpen} onOpenChange={setActivityDialogOpen}>
            <DialogTrigger asChild>
              <Button className="btn-primary" data-testid="log-activity-btn">
                <Plus className="h-4 w-4 mr-2" />
                Log Activity
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Activity</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Activity Type</label>
                  <Select 
                    value={newActivity.activity_type}
                    onValueChange={(v) => setNewActivity(prev => ({ ...prev, activity_type: v }))}
                  >
                    <SelectTrigger data-testid="activity-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTIVITY_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <type.icon className="h-4 w-4" />
                            {type.label}
                            {type.points > 0 && (
                              <span className="text-xs text-primary">+{type.points} pts</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Notes</label>
                  <Textarea
                    value={newActivity.notes}
                    onChange={(e) => setNewActivity(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Add notes about this activity..."
                    className="form-input"
                    data-testid="activity-notes-input"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Next Follow-up</label>
                  <input
                    type="datetime-local"
                    value={newActivity.next_follow_up}
                    onChange={(e) => setNewActivity(prev => ({ ...prev, next_follow_up: e.target.value }))}
                    className="form-input w-full px-3 py-2 rounded-lg border border-slate-200"
                    data-testid="follow-up-input"
                  />
                </div>
                <Button 
                  onClick={handleLogActivity} 
                  className="w-full btn-primary"
                  disabled={savingActivity}
                  data-testid="save-activity-btn"
                >
                  {savingActivity ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Log Activity"
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button 
            variant="outline"
            onClick={() => navigate(`/leads/${id}/edit`)}
            data-testid="edit-lead-btn"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Card */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500 mb-1">Current Status</p>
                  <Badge className={`status-badge ${getStatusColor(lead.status)}`}>
                    {getStatusLabel(lead.status)}
                  </Badge>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-500 mb-1">Assigned To</p>
                  <p className="font-medium text-slate-900">{lead.assigned_rep_name || "Unassigned"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Phone className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Phone</p>
                    <p className="font-medium">{lead.phone_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <MapPin className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Location</p>
                    <p className="font-medium">{lead.area}, {lead.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Building2 className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Branches</p>
                    <p className="font-medium">{lead.num_branches}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Calendar className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Monthly Appointments</p>
                    <p className="font-medium">{lead.monthly_appointments}</p>
                  </div>
                </div>
              </div>
              
              {lead.address && (
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-sm text-slate-500 mb-1">Full Address</p>
                  <p className="text-slate-700">{lead.address}</p>
                </div>
              )}

              {lead.notes && (
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-sm text-slate-500 mb-1">Notes</p>
                  <p className="text-slate-700">{lead.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sprints */}
          {sprints.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Sprint History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {sprints.map((sprint) => (
                    <div 
                      key={sprint.id}
                      className="p-4 bg-slate-50 rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Badge className={
                          sprint.status === "completed" 
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                            : sprint.status === "active"
                            ? "bg-blue-50 text-blue-700 border border-blue-100"
                            : "bg-slate-100 text-slate-700"
                        }>
                          {sprint.status}
                        </Badge>
                        <span className="text-sm text-slate-500">
                          {formatDate(sprint.start_date)} - {formatDate(sprint.end_date)}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-4 mt-3">
                        <div className="text-center">
                          <p className="text-lg font-semibold text-slate-900">{sprint.appointments_confirmed}</p>
                          <p className="text-xs text-slate-500">Confirmed</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-slate-900">{sprint.calls_handled}</p>
                          <p className="text-xs text-slate-500">Calls</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-slate-900">{sprint.rescheduled}</p>
                          <p className="text-xs text-slate-500">Rescheduled</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-slate-900">{sprint.feedback_collected}</p>
                          <p className="text-xs text-slate-500">Feedback</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Timeline */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-slate-500 text-sm">No activities yet</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {activities.map((activity, index) => {
                    const activityType = ACTIVITY_TYPES.find(t => t.value === activity.activity_type);
                    const Icon = activityType?.icon || MessageSquare;
                    
                    return (
                      <div key={activity.id} className="timeline-item">
                        <div className="flex items-start gap-3">
                          <div className="p-1.5 bg-primary/10 rounded-full mt-0.5">
                            <Icon className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-slate-900">
                              {activityType?.label || activity.activity_type}
                            </p>
                            {activity.notes && (
                              <p className="text-sm text-slate-600 mt-0.5">{activity.notes}</p>
                            )}
                            <p className="text-xs text-slate-400 mt-1">
                              {formatDateTime(activity.created_at)} • {activity.rep_name}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Info */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Lead Source</span>
                  <span className="font-medium">{lead.lead_source}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Created</span>
                  <span className="font-medium">{formatDate(lead.created_at)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Last Updated</span>
                  <span className="font-medium">{formatDate(lead.updated_at)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
