import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders, formatCurrency } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { toast } from "sonner";
import {
  Loader2,
  Target,
  Plus,
  Edit,
  Trash,
  Users,
  DollarSign,
} from "lucide-react";

export default function TargetsPage() {
  const { isAdmin } = useAuth();
  const [targets, setTargets] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [formData, setFormData] = useState({
    rep_id: "",
    month: selectedMonth,
    daily_visits_target: 15,
    monthly_meetings_target: 100,
    monthly_pitches_target: 60,
    monthly_sprints_target: 20,
    monthly_subscriptions_target: 12,
    micro_deals_target: 2,
    small_deals_target: 2,
    growth_deals_target: 1,
    enterprise_deals_target: 0,
    revenue_target: 200000,
  });

  useEffect(() => {
    fetchData();
  }, [selectedMonth]);

  const fetchData = async () => {
    try {
      const [targetsRes, repsRes] = await Promise.all([
        fetch(`${API_URL}/targets?month=${selectedMonth}`, { headers: authHeaders() }),
        fetch(`${API_URL}/users/sales-reps`, { headers: authHeaders() }),
      ]);

      if (!targetsRes.ok || !repsRes.ok) throw new Error("Failed to fetch data");

      const [targetsData, repsData] = await Promise.all([
        targetsRes.json(),
        repsRes.json(),
      ]);

      setTargets(targetsData);
      setSalesReps(repsData);
    } catch (error) {
      toast.error("Failed to load targets");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.rep_id) {
      toast.error("Please select a sales rep");
      return;
    }

    setSaving(true);
    try {
      const url = editingTarget
        ? `${API_URL}/targets/${editingTarget.id}`
        : `${API_URL}/targets`;
      const method = editingTarget ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to save target");
      }

      toast.success(editingTarget ? "Target updated!" : "Target created!");
      setDialogOpen(false);
      setEditingTarget(null);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (target) => {
    setEditingTarget(target);
    setFormData({
      rep_id: target.rep_id,
      month: target.month,
      daily_visits_target: target.daily_visits_target,
      monthly_meetings_target: target.monthly_meetings_target,
      monthly_pitches_target: target.monthly_pitches_target,
      monthly_sprints_target: target.monthly_sprints_target,
      monthly_subscriptions_target: target.monthly_subscriptions_target,
      micro_deals_target: target.micro_deals_target,
      small_deals_target: target.small_deals_target,
      growth_deals_target: target.growth_deals_target,
      enterprise_deals_target: target.enterprise_deals_target,
      revenue_target: target.revenue_target,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (targetId) => {
    if (!window.confirm("Delete this target?")) return;

    try {
      const response = await fetch(`${API_URL}/targets/${targetId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!response.ok) throw new Error("Failed to delete");

      toast.success("Target deleted");
      fetchData();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      rep_id: "",
      month: selectedMonth,
      daily_visits_target: 15,
      monthly_meetings_target: 100,
      monthly_pitches_target: 60,
      monthly_sprints_target: 20,
      monthly_subscriptions_target: 12,
      micro_deals_target: 2,
      small_deals_target: 2,
      growth_deals_target: 1,
      enterprise_deals_target: 0,
      revenue_target: 200000,
    });
  };

  const calculateEstimatedRevenue = () => {
    return (
      formData.micro_deals_target * 5500 +
      formData.small_deals_target * 9000 +
      formData.growth_deals_target * 16500 +
      formData.enterprise_deals_target * 22000
    );
  };

  const totalRevenue = targets.reduce((acc, t) => acc + t.revenue_target, 0);
  const totalDeals = targets.reduce(
    (acc, t) =>
      acc +
      t.micro_deals_target +
      t.small_deals_target +
      t.growth_deals_target +
      t.enterprise_deals_target,
    0
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="targets-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Target className="h-8 w-8 text-primary" />
            Sales Target Manager
          </h1>
          <p className="text-slate-500 mt-1">Configure monthly targets for each rep</p>
        </div>
        <div className="flex gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-40" data-testid="month-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[...Array(6)].map((_, i) => {
                const date = new Date();
                date.setMonth(date.getMonth() - 2 + i);
                const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                return (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              setEditingTarget(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button className="btn-primary" data-testid="add-target-btn">
                <Plus className="h-4 w-4 mr-2" />
                Add Target
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingTarget ? "Edit Target" : "Create Sales Target"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-6 pt-4">
                {/* Rep & Month */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Sales Rep</Label>
                    <Select
                      value={formData.rep_id}
                      onValueChange={(v) => setFormData((prev) => ({ ...prev, rep_id: v }))}
                      disabled={!!editingTarget}
                    >
                      <SelectTrigger data-testid="target-rep-select">
                        <SelectValue placeholder="Select rep" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesReps.map((rep) => (
                          <SelectItem key={rep.id} value={rep.id}>
                            {rep.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Month</Label>
                    <Input
                      type="month"
                      value={formData.month}
                      onChange={(e) => setFormData((prev) => ({ ...prev, month: e.target.value }))}
                      disabled={!!editingTarget}
                      className="form-input"
                    />
                  </div>
                </div>

                {/* Activity Targets */}
                <div>
                  <h4 className="font-medium mb-3">Activity Targets</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Daily Visits</Label>
                      <Input
                        type="number"
                        value={formData.daily_visits_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, daily_visits_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Monthly Meetings</Label>
                      <Input
                        type="number"
                        value={formData.monthly_meetings_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, monthly_meetings_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Monthly Pitches</Label>
                      <Input
                        type="number"
                        value={formData.monthly_pitches_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, monthly_pitches_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Monthly Sprints</Label>
                      <Input
                        type="number"
                        value={formData.monthly_sprints_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, monthly_sprints_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Monthly Subscriptions</Label>
                      <Input
                        type="number"
                        value={formData.monthly_subscriptions_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, monthly_subscriptions_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>

                {/* Subscription Tier Targets */}
                <div>
                  <h4 className="font-medium mb-3">Subscription Tier Targets</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Micro (≤300 appts)</Label>
                      <Input
                        type="number"
                        value={formData.micro_deals_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, micro_deals_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                      <p className="text-xs text-slate-500">₹5,500/mo avg</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Small (≤600 appts)</Label>
                      <Input
                        type="number"
                        value={formData.small_deals_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, small_deals_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                      <p className="text-xs text-slate-500">₹9,000/mo avg</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Growth (≤1000 appts)</Label>
                      <Input
                        type="number"
                        value={formData.growth_deals_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, growth_deals_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                      <p className="text-xs text-slate-500">₹16,500/mo avg</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Enterprise (≤1500 appts)</Label>
                      <Input
                        type="number"
                        value={formData.enterprise_deals_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, enterprise_deals_target: parseInt(e.target.value) || 0 }))}
                        className="form-input"
                      />
                      <p className="text-xs text-slate-500">₹22,000/mo avg</p>
                    </div>
                  </div>
                </div>

                {/* Revenue Target */}
                <div>
                  <h4 className="font-medium mb-3">Revenue Target</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Revenue Target (₹)</Label>
                      <Input
                        type="number"
                        value={formData.revenue_target}
                        onChange={(e) => setFormData((prev) => ({ ...prev, revenue_target: parseFloat(e.target.value) || 0 }))}
                        className="form-input"
                      />
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-sm text-slate-600">Estimated from tier targets:</p>
                      <p className="text-lg font-bold text-primary">
                        {formatCurrency(calculateEstimatedRevenue())}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleSubmit}
                  className="w-full btn-primary"
                  disabled={saving}
                  data-testid="save-target-btn"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : editingTarget ? (
                    "Update Target"
                  ) : (
                    "Create Target"
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{targets.length}</p>
              <p className="text-sm text-slate-500">Reps with Targets</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <DollarSign className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
              <p className="text-sm text-slate-500">Total Revenue Target</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-lg">
              <Target className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalDeals}</p>
              <p className="text-sm text-slate-500">Total Deals Target</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <DollarSign className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {totalDeals > 0 ? formatCurrency(totalRevenue / totalDeals) : "₹0"}
              </p>
              <p className="text-sm text-slate-500">Avg Deal Value</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Targets Table */}
      {targets.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Target className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No targets set</h3>
            <p className="text-slate-500 mb-4">Create targets for your sales reps for {selectedMonth}</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rep</TableHead>
                  <TableHead className="text-center">Daily Visits</TableHead>
                  <TableHead className="text-center">Meetings</TableHead>
                  <TableHead className="text-center">Pitches</TableHead>
                  <TableHead className="text-center">Sprints</TableHead>
                  <TableHead className="text-center">Subscriptions</TableHead>
                  <TableHead className="text-center">Micro</TableHead>
                  <TableHead className="text-center">Small</TableHead>
                  <TableHead className="text-center">Growth</TableHead>
                  <TableHead className="text-center">Enterprise</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {targets.map((target) => (
                  <TableRow key={target.id} data-testid={`target-row-${target.id}`}>
                    <TableCell className="font-medium">{target.rep_name}</TableCell>
                    <TableCell className="text-center">{target.daily_visits_target}</TableCell>
                    <TableCell className="text-center">{target.monthly_meetings_target}</TableCell>
                    <TableCell className="text-center">{target.monthly_pitches_target}</TableCell>
                    <TableCell className="text-center">{target.monthly_sprints_target}</TableCell>
                    <TableCell className="text-center">{target.monthly_subscriptions_target}</TableCell>
                    <TableCell className="text-center text-slate-500">{target.micro_deals_target}</TableCell>
                    <TableCell className="text-center text-slate-500">{target.small_deals_target}</TableCell>
                    <TableCell className="text-center text-emerald-600 font-medium">{target.growth_deals_target}</TableCell>
                    <TableCell className="text-center text-purple-600 font-medium">{target.enterprise_deals_target}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(target.revenue_target)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(target)}
                          data-testid={`edit-target-${target.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-700"
                          onClick={() => handleDelete(target.id)}
                          data-testid={`delete-target-${target.id}`}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
