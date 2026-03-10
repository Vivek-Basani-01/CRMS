import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders, formatCurrency } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Loader2,
  Target,
  Users,
  MessageSquare,
  Zap,
  CreditCard,
  Trophy,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { Button } from "../components/ui/button";

export default function WarRoomPage() {
  const { isAdmin } = useAuth();
  const [warRoomData, setWarRoomData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchWarRoomData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchWarRoomData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchWarRoomData = async () => {
    try {
      const [warRoomRes, alertsRes] = await Promise.all([
        fetch(`${API_URL}/dashboard/war-room-enhanced`, { headers: authHeaders() }),
        fetch(`${API_URL}/performance-alerts`, { headers: authHeaders() }),
      ]);

      if (!warRoomRes.ok) throw new Error("Failed to fetch war room data");

      const [warRoomResult, alertsResult] = await Promise.all([
        warRoomRes.json(),
        alertsRes.ok ? alertsRes.json() : [],
      ]);

      setWarRoomData(warRoomResult);
      setAlerts(alertsResult);
    } catch (error) {
      toast.error("Failed to load war room");
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWarRoomData();
  };

  const getStatusBadge = (status) => {
    const colors = {
      green: "bg-emerald-100 text-emerald-700 border-emerald-200",
      yellow: "bg-amber-100 text-amber-700 border-amber-200",
      red: "bg-red-100 text-red-700 border-red-200",
    };
    return colors[status] || colors.yellow;
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const { reps, totals, day_of_month } = warRoomData || { reps: [], totals: {}, day_of_month: 1 };

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="war-room-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Target className="h-8 w-8 text-primary" />
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              Daily War Room
            </h1>
          </div>
          <p className="text-slate-500">{today} • Day {day_of_month} of the month</p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleRefresh}
          disabled={refreshing}
          data-testid="refresh-war-room"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Performance Alerts */}
      {alerts.length > 0 && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Performance Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.slice(0, 5).map((alert, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg ${
                    alert.priority === "high" ? "bg-red-100" : "bg-amber-100"
                  }`}
                >
                  <p className={`text-sm font-medium ${
                    alert.priority === "high" ? "text-red-800" : "text-amber-800"
                  }`}>
                    {alert.message}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals?.daily_visits || 0}</p>
              <p className="text-sm text-slate-500">Visits</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-lg">
              <MessageSquare className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals?.daily_meetings || 0}</p>
              <p className="text-sm text-slate-500">Meetings</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 rounded-lg">
              <Target className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals?.daily_pitches || 0}</p>
              <p className="text-sm text-slate-500">Pitches</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <Zap className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals?.mtd_sprints || 0}</p>
              <p className="text-sm text-slate-500">MTD Sprints</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <CreditCard className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals?.mtd_subscriptions || 0}</p>
              <p className="text-sm text-slate-500">MTD Subs</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totals?.mtd_mrr || 0)}</p>
              <p className="text-sm text-slate-500">MTD MRR</p>
            </div>
          </div>
        </Card>
      </div>

      {/* War Room Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Team Performance Today
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reps.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No activity yet today</h3>
              <p className="text-slate-500">Team performance will appear here as reps log activities</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="war-room-table">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Rep</TableHead>
                    <TableHead>Territory</TableHead>
                    <TableHead className="text-center">
                      <div className="flex flex-col items-center">
                        <span>Visits</span>
                        <span className="text-xs text-slate-400 font-normal">Today</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex flex-col items-center">
                        <span>Meetings</span>
                        <span className="text-xs text-slate-400 font-normal">Today</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex flex-col items-center">
                        <span>Pitches</span>
                        <span className="text-xs text-slate-400 font-normal">Today</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex flex-col items-center">
                        <span>Sprints</span>
                        <span className="text-xs text-slate-400 font-normal">MTD</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex flex-col items-center">
                        <span>Subs</span>
                        <span className="text-xs text-slate-400 font-normal">MTD</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-right">MRR</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reps.map((rep, index) => (
                    <TableRow key={rep.rep_id} data-testid={`war-room-row-${rep.rep_id}`}>
                      <TableCell>
                        {index < 3 ? (
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                            index === 0 ? "bg-amber-100" :
                            index === 1 ? "bg-slate-200" :
                            "bg-orange-100"
                          }`}>
                            <Trophy className={`h-4 w-4 ${
                              index === 0 ? "text-amber-600" :
                              index === 1 ? "text-slate-600" :
                              "text-orange-600"
                            }`} />
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">{index + 1}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">
                              {rep.rep_name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="font-medium text-slate-900">{rep.rep_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-500">{rep.territory}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={`${getStatusBadge(rep.status?.visits)} tabular-nums`}>
                          {rep.daily_visits} / {rep.daily_visits_target}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="tabular-nums font-medium">{rep.daily_meetings}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`${getStatusBadge(rep.status?.pitches)} tabular-nums`}>
                          {rep.daily_pitches}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`${getStatusBadge(rep.status?.sprints)} tabular-nums`}>
                          {rep.mtd_sprints} / {rep.mtd_sprints_target}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`${getStatusBadge(rep.status?.subscriptions)} tabular-nums`}>
                          {rep.mtd_subscriptions} / {rep.mtd_subs_target}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(rep.mtd_mrr)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-bold text-slate-900 tabular-nums">{rep.points}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-6 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
          <span>On Target</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-amber-500"></div>
          <span>Behind Pace</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Underperforming</span>
        </div>
      </div>
    </div>
  );
}
