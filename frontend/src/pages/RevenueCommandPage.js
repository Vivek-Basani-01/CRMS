import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders, formatCurrency } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Loader2,
  DollarSign,
  Target,
  TrendingUp,
  Zap,
  Users,
  CreditCard,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const TIER_COLORS = {
  Micro: "#94a3b8",
  Small: "#3b82f6",
  Growth: "#10b981",
  Enterprise: "#8b5cf6",
};

export default function RevenueCommandPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await fetch(`${API_URL}/dashboard/revenue-command`, {
        headers: authHeaders(),
      });

      if (!response.ok) throw new Error("Failed to fetch revenue data");

      const result = await response.json();
      setData(result);
    } catch (error) {
      toast.error("Failed to load revenue command center");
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

  if (!data) return null;

  const { revenue, deals, pipeline, pricing_reference, month } = data;

  const monthName = new Date(month + "-01").toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Prepare chart data
  const tierChartData = Object.entries(deals.by_tier || {}).map(([tier, info]) => ({
    name: tier,
    deals: info.count,
    revenue: info.revenue,
    fill: TIER_COLORS[tier] || "#94a3b8",
  }));

  const pricingData = Object.entries(pricing_reference).map(([tier, price]) => ({
    tier,
    price,
    fill: TIER_COLORS[tier] || "#94a3b8",
  }));

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="revenue-command-page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <DollarSign className="h-8 w-8 text-emerald-500" />
          Revenue Command Center
        </h1>
        <p className="text-slate-500 mt-1">{monthName}</p>
      </div>

      {/* Revenue Target vs Achieved */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Revenue Target vs Achieved</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-sm text-slate-500">Target</p>
              <p className="text-3xl font-bold text-slate-900">{formatCurrency(revenue.target)}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-500">Achieved</p>
              <p className="text-3xl font-bold text-emerald-600">{formatCurrency(revenue.achieved)}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-500">Gap</p>
              <p className="text-3xl font-bold text-amber-600">{formatCurrency(revenue.gap)}</p>
            </div>
          </div>
          
          <div className="mt-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">Progress</span>
              <span className="font-medium">{revenue.progress}%</span>
            </div>
            <Progress value={revenue.progress} className="h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pipeline.total_leads}</p>
              <p className="text-sm text-slate-500">Total Leads</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <Zap className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pipeline.active_sprints}</p>
              <p className="text-sm text-slate-500">Active Sprints</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pipeline.sprint_conversion_rate}%</p>
              <p className="text-sm text-slate-500">Sprint Conversion</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-lg">
              <Target className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(pipeline.pipeline_value)}</p>
              <p className="text-sm text-slate-500">Pipeline Value</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Deals by Tier */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Deals by Tier</CardTitle>
          </CardHeader>
          <CardContent>
            {tierChartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={tierChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, deals }) => `${name}: ${deals}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="deals"
                    >
                      {tierChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name, props) => [value, name === "deals" ? "Deals" : name]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">
                No deals closed yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pricing Matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Subscription Pricing Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pricingData.map((item) => (
                <div 
                  key={item.tier}
                  className="flex items-center justify-between p-4 rounded-lg"
                  style={{ backgroundColor: `${item.fill}15` }}
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.fill }}
                    ></div>
                    <div>
                      <p className="font-medium text-slate-900">{item.tier}</p>
                      <p className="text-xs text-slate-500">
                        {item.tier === "Micro" && "≤300 appointments"}
                        {item.tier === "Small" && "≤600 appointments"}
                        {item.tier === "Growth" && "≤1000 appointments"}
                        {item.tier === "Enterprise" && "≤1500 appointments"}
                      </p>
                    </div>
                  </div>
                  <p className="text-xl font-bold" style={{ color: item.fill }}>
                    {formatCurrency(item.price)}/mo
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subscription Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            Subscription Matrix Tracking
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(TIER_COLORS).map(([tier, color]) => {
              const tierData = deals.by_tier?.[tier] || { count: 0, revenue: 0 };
              return (
                <div 
                  key={tier}
                  className="p-4 rounded-lg border-2"
                  style={{ borderColor: color }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: color }}
                    ></div>
                    <span className="font-semibold text-slate-900">{tier}</span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-3xl font-bold" style={{ color }}>{tierData.count}</p>
                      <p className="text-xs text-slate-500">Deals Closed</p>
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-slate-700">{formatCurrency(tierData.revenue)}</p>
                      <p className="text-xs text-slate-500">MRR Generated</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total Summary */}
          <div className="mt-6 p-4 bg-slate-100 rounded-lg">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-slate-900">{deals.total}</p>
                <p className="text-sm text-slate-500">Total Deals</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">{formatCurrency(revenue.achieved)}</p>
                <p className="text-sm text-slate-500">Total MRR</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {deals.total > 0 ? formatCurrency(revenue.achieved / deals.total) : "₹0"}
                </p>
                <p className="text-sm text-slate-500">Avg Deal Size</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
