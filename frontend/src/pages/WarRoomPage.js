import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders } from "../lib/utils";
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
} from "lucide-react";

export default function WarRoomPage() {
  const { isAdmin } = useAuth();
  const [warRoomData, setWarRoomData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWarRoomData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchWarRoomData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchWarRoomData = async () => {
    try {
      const response = await fetch(`${API_URL}/dashboard/war-room`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Failed to fetch war room data");
      const data = await response.json();
      setWarRoomData(data);
    } catch (error) {
      toast.error("Failed to load war room");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const totals = warRoomData.reduce(
    (acc, rep) => ({
      visits: acc.visits + rep.visits,
      meetings: acc.meetings + rep.meetings,
      pitches: acc.pitches + rep.pitches,
      sprints: acc.sprints + rep.sprints,
      subscriptions: acc.subscriptions + rep.subscriptions,
    }),
    { visits: 0, meetings: 0, pitches: 0, sprints: 0, subscriptions: 0 }
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="war-room-page">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Target className="h-8 w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Daily War Room
          </h1>
        </div>
        <p className="text-slate-500">{today}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals.visits}</p>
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
              <p className="text-2xl font-bold text-slate-900">{totals.meetings}</p>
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
              <p className="text-2xl font-bold text-slate-900">{totals.pitches}</p>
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
              <p className="text-2xl font-bold text-slate-900">{totals.sprints}</p>
              <p className="text-sm text-slate-500">Sprints</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <CreditCard className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totals.subscriptions}</p>
              <p className="text-sm text-slate-500">Subs</p>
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
          {warRoomData.length === 0 ? (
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
                    <TableHead className="text-center">Visits</TableHead>
                    <TableHead className="text-center">Meetings</TableHead>
                    <TableHead className="text-center">Pitches</TableHead>
                    <TableHead className="text-center">Sprints</TableHead>
                    <TableHead className="text-center">Subs</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {warRoomData.map((rep, index) => (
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
                      <TableCell className="text-center">
                        <Badge variant={rep.visits > 0 ? "default" : "secondary"} className="tabular-nums">
                          {rep.visits}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={rep.meetings > 0 ? "default" : "secondary"} className="tabular-nums">
                          {rep.meetings}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={rep.pitches > 0 ? "default" : "secondary"} className="tabular-nums">
                          {rep.pitches}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={rep.sprints > 0 ? "default" : "secondary"} className="tabular-nums bg-amber-50 text-amber-700 border border-amber-200">
                          {rep.sprints}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={rep.subscriptions > 0 ? "default" : "secondary"} className="tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {rep.subscriptions}
                        </Badge>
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
    </div>
  );
}
