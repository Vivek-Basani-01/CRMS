import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import {
  Loader2,
  Bell,
  AlertTriangle,
  Clock,
  RefreshCw,
  Zap,
  ChevronRight,
} from "lucide-react";

export default function AlertsPage() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await fetch(`${API_URL}/alerts`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Failed to fetch alerts");
      const data = await response.json();
      setAlerts(data);
    } catch (error) {
      toast.error("Failed to load alerts");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case "sprint_ending":
        return <Zap className="h-5 w-5 text-amber-500" />;
      case "renewal_approaching":
        return <RefreshCw className="h-5 w-5 text-blue-500" />;
      case "inactive_lead":
        return <Clock className="h-5 w-5 text-slate-500" />;
      default:
        return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  const getAlertBgClass = (priority) => {
    switch (priority) {
      case "high":
        return "bg-red-50 border-red-200";
      case "medium":
        return "bg-amber-50 border-amber-200";
      case "low":
        return "bg-slate-50 border-slate-200";
      default:
        return "bg-slate-50 border-slate-200";
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-700 border-red-200";
      case "medium":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "low":
        return "bg-slate-100 text-slate-700 border-slate-200";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const highPriorityAlerts = alerts.filter((a) => a.priority === "high");
  const mediumPriorityAlerts = alerts.filter((a) => a.priority === "medium");
  const lowPriorityAlerts = alerts.filter((a) => a.priority === "low");

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="alerts-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Bell className="h-7 w-7 text-primary" />
            Alerts
          </h1>
          <p className="text-slate-500 mt-1">{alerts.length} active alerts</p>
        </div>
        <Button variant="outline" onClick={fetchAlerts} data-testid="refresh-alerts-btn">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Summary */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="bg-red-50 border-red-200">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-red-600 font-medium">High Priority</p>
                <p className="text-2xl font-bold text-red-700">{highPriorityAlerts.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-400" />
            </CardContent>
          </Card>
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-amber-600 font-medium">Medium Priority</p>
                <p className="text-2xl font-bold text-amber-700">{mediumPriorityAlerts.length}</p>
              </div>
              <Clock className="h-8 w-8 text-amber-400" />
            </CardContent>
          </Card>
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">Low Priority</p>
                <p className="text-2xl font-bold text-slate-700">{lowPriorityAlerts.length}</p>
              </div>
              <Bell className="h-8 w-8 text-slate-400" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alerts List */}
      {alerts.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Bell className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">All caught up!</h3>
            <p className="text-slate-500">No alerts to show. Keep up the great work!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert, index) => (
            <Card
              key={index}
              className={`${getAlertBgClass(alert.priority)} border hover:shadow-md transition-all cursor-pointer`}
              onClick={() => navigate(`/leads/${alert.lead_id}`)}
              data-testid={`alert-card-${index}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      {getAlertIcon(alert.type)}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{alert.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={`status-badge ${getPriorityBadgeClass(alert.priority)}`}>
                          {alert.priority}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {alert.type.replace("_", " ")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
