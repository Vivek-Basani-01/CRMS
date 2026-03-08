import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders, formatCurrency, formatNumber } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Users,
  TrendingUp,
  Zap,
  DollarSign,
  CheckCircle,
  Target,
  Award,
  Trophy,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [funnel, setFunnel] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, funnelRes, leaderboardRes] = await Promise.all([
        fetch(`${API_URL}/dashboard/stats`, { headers: authHeaders() }),
        fetch(`${API_URL}/dashboard/funnel`, { headers: authHeaders() }),
        fetch(`${API_URL}/leaderboard`, { headers: authHeaders() }),
      ]);

      if (!statsRes.ok || !funnelRes.ok || !leaderboardRes.ok) {
        throw new Error("Failed to fetch dashboard data");
      }

      const [statsData, funnelData, leaderboardData] = await Promise.all([
        statsRes.json(),
        funnelRes.json(),
        leaderboardRes.json(),
      ]);

      setStats(statsData);
      setFunnel(funnelData);
      setLeaderboard(leaderboardData.slice(0, 5));
    } catch (error) {
      toast.error("Failed to load dashboard");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const metricCards = [
    {
      title: "Total Leads",
      value: stats?.total_leads || 0,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Pipeline Value",
      value: formatCurrency(stats?.pipeline_value || 0),
      icon: TrendingUp,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
    },
    {
      title: "Active Sprints",
      value: stats?.active_sprints || 0,
      icon: Zap,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: "MRR",
      value: formatCurrency(stats?.mrr || 0),
      icon: DollarSign,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="dashboard-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          {greeting()}, {user?.name?.split(" ")[0]}
        </h1>
        <p className="text-slate-500 mt-1">
          {isAdmin ? "Here's your command center overview" : "Here's your sales performance today"}
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metricCards.map((metric, index) => (
          <Card key={index} className="metric-card" data-testid={`metric-${metric.title.toLowerCase().replace(' ', '-')}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 font-medium">{metric.title}</p>
                <p className="text-2xl md:text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metric.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-lg ${metric.bgColor}`}>
                <metric.icon className={`h-5 w-5 ${metric.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Sales Funnel */}
        <Card data-testid="sales-funnel-chart">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold">Sales Funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis dataKey="stage" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Bar dataKey="value" fill="#0066FF" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Conversion Stats */}
        <Card data-testid="conversion-stats">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold">Conversion Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">Sprint Conversion</p>
                    <p className="text-sm text-slate-500">Sprints to Subscriptions</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-emerald-600 tabular-nums">
                    {stats?.sprint_conversion_rate || 0}%
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Target className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">Active Subscriptions</p>
                    <p className="text-sm text-slate-500">Currently active</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600 tabular-nums">
                    {stats?.total_subscriptions || 0}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4">
                {Object.entries(stats?.status_counts || {}).slice(0, 3).map(([status, count]) => (
                  <div key={status} className="text-center p-3 bg-slate-50/50 rounded-lg">
                    <p className="text-lg font-semibold text-slate-900 tabular-nums">{count}</p>
                    <p className="text-xs text-slate-500 capitalize mt-0.5">
                      {status.replace('_', ' ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard */}
      <Card data-testid="leaderboard-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Top Performers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {leaderboard.map((rep, index) => (
              <div
                key={rep.id}
                className="flex items-center justify-between p-3 bg-slate-50/50 rounded-lg hover:bg-slate-100/50 transition-colors"
                data-testid={`leaderboard-item-${index}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    index === 0 ? 'bg-amber-100 text-amber-700' :
                    index === 1 ? 'bg-slate-200 text-slate-700' :
                    index === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{rep.name}</p>
                    <p className="text-xs text-slate-500">{rep.points} points</p>
                  </div>
                </div>
                {index < 3 && (
                  <Award className={`h-5 w-5 ${
                    index === 0 ? 'text-amber-500' :
                    index === 1 ? 'text-slate-400' :
                    'text-orange-400'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
