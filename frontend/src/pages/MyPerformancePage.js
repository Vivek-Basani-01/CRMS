import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders, formatCurrency } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Loader2,
  Target,
  Users,
  MessageSquare,
  Zap,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Trophy,
} from "lucide-react";

export default function MyPerformancePage() {
  const { user } = useAuth();
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      const response = await fetch(`${API_URL}/performance/${user.id}`, {
        headers: authHeaders(),
      });

      if (!response.ok) throw new Error("Failed to fetch performance");

      const data = await response.json();
      setPerformance(data);
    } catch (error) {
      toast.error("Failed to load performance data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!performance) return null;

  const { targets, actuals, progress, gaps, subscription_mix, days_remaining, projected_mrr } = performance;

  const getProgressColor = (value) => {
    if (value >= 100) return "bg-emerald-500";
    if (value >= 70) return "bg-amber-500";
    return "bg-red-500";
  };

  const monthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="my-performance-page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <Trophy className="h-8 w-8 text-amber-500" />
          My Performance
        </h1>
        <p className="text-slate-500 mt-1">{monthName} • {days_remaining} days remaining</p>
      </div>

      {/* Monthly Progress Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Monthly Target Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Clinic Visits */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-500" />
                  Clinic Visits
                </span>
                <span className="text-sm text-slate-500">
                  {actuals.monthly_visits} / {targets.monthly_meetings_target}
                </span>
              </div>
              <Progress value={progress.visits} className="h-3" />
              <p className="text-xs text-slate-500">Today: {actuals.daily_visits} visits</p>
            </div>

            {/* Doctor Meetings */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-purple-500" />
                  Doctor Meetings
                </span>
                <span className="text-sm text-slate-500">
                  {actuals.monthly_meetings} / {targets.monthly_meetings_target}
                </span>
              </div>
              <Progress value={progress.meetings} className="h-3" />
            </div>

            {/* Pitches */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Target className="h-4 w-4 text-indigo-500" />
                  Pitches Delivered
                </span>
                <span className="text-sm text-slate-500">
                  {actuals.monthly_pitches} / {targets.monthly_pitches_target}
                </span>
              </div>
              <Progress value={progress.pitches} className="h-3" />
            </div>

            {/* Sprints */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Sprints Sold
                </span>
                <span className="text-sm text-slate-500">
                  {actuals.monthly_sprints} / {targets.monthly_sprints_target}
                </span>
              </div>
              <Progress value={progress.sprints} className="h-3" />
            </div>

            {/* Subscriptions */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-500" />
                  Subscriptions Closed
                </span>
                <span className="text-sm text-slate-500">
                  {actuals.monthly_subscriptions} / {targets.monthly_subscriptions_target}
                </span>
              </div>
              <Progress value={progress.subscriptions} className="h-3" />
            </div>

            {/* Revenue */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                  Revenue
                </span>
                <span className="text-sm text-slate-500">
                  {formatCurrency(actuals.revenue)} / {formatCurrency(targets.revenue_target)}
                </span>
              </div>
              <Progress value={progress.revenue} className="h-3" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscription Mix & Target Gap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Subscription Mix */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Deals Closed This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge className="bg-slate-200 text-slate-700">Micro</Badge>
                  <span className="text-slate-600">≤300 appointments</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold">{subscription_mix.micro}</span>
                  <span className="text-slate-400"> / {targets.micro_deals_target}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge className="bg-blue-100 text-blue-700">Small</Badge>
                  <span className="text-slate-600">≤600 appointments</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold">{subscription_mix.small}</span>
                  <span className="text-slate-400"> / {targets.small_deals_target}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge className="bg-emerald-100 text-emerald-700">Growth</Badge>
                  <span className="text-slate-600">≤1000 appointments</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-emerald-600">{subscription_mix.growth}</span>
                  <span className="text-slate-400"> / {targets.growth_deals_target}</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge className="bg-purple-100 text-purple-700">Enterprise</Badge>
                  <span className="text-slate-600">≤1500 appointments</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-purple-600">{subscription_mix.enterprise}</span>
                  <span className="text-slate-400"> / {targets.enterprise_deals_target}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Target Gap */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              What You Need to Hit Target
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {gaps.sprints_needed > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-amber-900">
                        {gaps.sprints_needed} more sprints needed
                      </p>
                      <p className="text-sm text-amber-700">
                        {Math.ceil(gaps.sprints_needed / days_remaining)} per day for remaining {days_remaining} days
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {gaps.subscriptions_needed > 0 && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">
                        {gaps.subscriptions_needed} more subscriptions needed
                      </p>
                      <p className="text-sm text-blue-700">
                        Close {gaps.subscriptions_needed} deals in {days_remaining} days
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {gaps.growth_enterprise_needed > 0 && (
                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Target className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="font-medium text-purple-900">
                        {gaps.growth_enterprise_needed} Growth/Enterprise deal required
                      </p>
                      <p className="text-sm text-purple-700">
                        Must close at least 1 Growth or Enterprise deal
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {gaps.sprints_needed === 0 && gaps.subscriptions_needed === 0 && gaps.growth_enterprise_needed === 0 && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-center">
                  <Trophy className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-medium text-emerald-900">You're on track!</p>
                  <p className="text-sm text-emerald-700">Keep up the great work</p>
                </div>
              )}

              {/* Projected MRR */}
              <div className="p-4 bg-slate-100 rounded-lg mt-4">
                <p className="text-sm text-slate-600 mb-1">Projected MRR if targets achieved</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(projected_mrr)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Today's Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-3xl font-bold text-blue-600">{actuals.daily_visits}</p>
              <p className="text-sm text-slate-600 mt-1">Visits</p>
              <p className="text-xs text-slate-400">Target: {targets.daily_visits_target}</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-3xl font-bold text-purple-600">{actuals.monthly_meetings > 0 ? Math.floor(actuals.monthly_meetings / 30) : 0}</p>
              <p className="text-sm text-slate-600 mt-1">Meetings</p>
              <p className="text-xs text-slate-400">Daily avg</p>
            </div>
            <div className="text-center p-4 bg-indigo-50 rounded-lg">
              <p className="text-3xl font-bold text-indigo-600">{actuals.monthly_pitches > 0 ? Math.floor(actuals.monthly_pitches / 30) : 0}</p>
              <p className="text-sm text-slate-600 mt-1">Pitches</p>
              <p className="text-xs text-slate-400">Daily avg</p>
            </div>
            <div className="text-center p-4 bg-emerald-50 rounded-lg">
              <p className="text-3xl font-bold text-emerald-600">{user.points || 0}</p>
              <p className="text-sm text-slate-600 mt-1">Total Points</p>
              <p className="text-xs text-slate-400">This month</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
