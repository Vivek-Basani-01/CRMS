import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { 
  API_URL, 
  authHeaders, 
  formatDate,
  formatCurrency,
  PLAN_TYPES,
  CONTRACT_TYPES,
} from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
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
  Plus,
  CreditCard,
  DollarSign,
  Calendar,
  Building2,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

export default function SubscriptionsPage() {
  const { isAdmin } = useAuth();
  const [subscriptions, setSubscriptions] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [newSub, setNewSub] = useState({
    lead_id: "",
    plan_type: "",
    contract_type: "",
    start_date: "",
    minutes_allocation: 5000,
    branch_count: 1,
    monthly_value: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [subsRes, leadsRes] = await Promise.all([
        fetch(`${API_URL}/subscriptions`, { headers: authHeaders() }),
        fetch(`${API_URL}/leads`, { headers: authHeaders() }),
      ]);

      if (!subsRes.ok || !leadsRes.ok) throw new Error("Failed to fetch data");

      const [subsData, leadsData] = await Promise.all([
        subsRes.json(),
        leadsRes.json(),
      ]);

      setSubscriptions(subsData);
      // Filter leads that completed sprint
      setLeads(leadsData.filter(l => l.status === "sprint_completed"));
    } catch (error) {
      toast.error("Failed to load subscriptions");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubscription = async () => {
    if (!newSub.lead_id || !newSub.plan_type || !newSub.contract_type || !newSub.start_date) {
      toast.error("Please fill all required fields");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/subscriptions`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(newSub),
      });

      if (!response.ok) throw new Error("Failed to create subscription");

      const points = newSub.plan_type === "Enterprise" ? "+100" : "+50";
      toast.success(`Subscription created! ${points} points`);
      setDialogOpen(false);
      setNewSub({
        lead_id: "",
        plan_type: "",
        contract_type: "",
        start_date: "",
        minutes_allocation: 5000,
        branch_count: 1,
        monthly_value: 0,
      });
      fetchData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const getPlanBadgeClass = (plan) => {
    switch (plan) {
      case "Enterprise": return "bg-purple-50 text-purple-700 border border-purple-100";
      case "Growth": return "bg-blue-50 text-blue-700 border border-blue-100";
      case "Small": return "bg-emerald-50 text-emerald-700 border border-emerald-100";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  const totalMRR = subscriptions.reduce((acc, s) => acc + (s.monthly_value || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="subscriptions-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Subscriptions
          </h1>
          <p className="text-slate-500 mt-1">Manage active subscriptions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary" data-testid="new-subscription-btn">
              <Plus className="h-4 w-4 mr-2" />
              Add Subscription
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Subscription</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Select Clinic</Label>
                <Select 
                  value={newSub.lead_id}
                  onValueChange={(v) => {
                    const lead = leads.find(l => l.id === v);
                    setNewSub(prev => ({ 
                      ...prev, 
                      lead_id: v,
                      branch_count: lead?.num_branches || 1,
                    }));
                  }}
                >
                  <SelectTrigger data-testid="sub-lead-select">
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
                    No eligible leads. Leads must have completed sprint.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Plan Type</Label>
                  <Select 
                    value={newSub.plan_type}
                    onValueChange={(v) => setNewSub(prev => ({ ...prev, plan_type: v }))}
                  >
                    <SelectTrigger data-testid="sub-plan-select">
                      <SelectValue placeholder="Select plan" />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAN_TYPES.map((plan) => (
                        <SelectItem key={plan} value={plan}>{plan}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contract Type</Label>
                  <Select 
                    value={newSub.contract_type}
                    onValueChange={(v) => setNewSub(prev => ({ ...prev, contract_type: v }))}
                  >
                    <SelectTrigger data-testid="sub-contract-select">
                      <SelectValue placeholder="Select contract" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTRACT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={newSub.start_date}
                  onChange={(e) => setNewSub(prev => ({ ...prev, start_date: e.target.value }))}
                  className="form-input"
                  data-testid="sub-start-date"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Minutes Allocation</Label>
                  <Input
                    type="number"
                    value={newSub.minutes_allocation}
                    onChange={(e) => setNewSub(prev => ({ ...prev, minutes_allocation: parseInt(e.target.value) || 0 }))}
                    className="form-input"
                    data-testid="sub-minutes"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Branch Count</Label>
                  <Input
                    type="number"
                    value={newSub.branch_count}
                    onChange={(e) => setNewSub(prev => ({ ...prev, branch_count: parseInt(e.target.value) || 1 }))}
                    className="form-input"
                    data-testid="sub-branches"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Monthly Value (INR)</Label>
                <Input
                  type="number"
                  value={newSub.monthly_value}
                  onChange={(e) => setNewSub(prev => ({ ...prev, monthly_value: parseFloat(e.target.value) || 0 }))}
                  className="form-input"
                  data-testid="sub-value"
                />
              </div>

              <Button 
                onClick={handleCreateSubscription}
                className="w-full btn-primary"
                disabled={saving || leads.length === 0}
                data-testid="create-subscription-btn"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    Create Subscription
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
            <div className="p-2.5 bg-emerald-50 rounded-lg">
              <DollarSign className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalMRR)}</p>
              <p className="text-sm text-slate-500">MRR</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              <CreditCard className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{subscriptions.length}</p>
              <p className="text-sm text-slate-500">Active</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-lg">
              <Building2 className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {subscriptions.reduce((acc, s) => acc + s.branch_count, 0)}
              </p>
              <p className="text-sm text-slate-500">Branches</p>
            </div>
          </div>
        </Card>
        <Card className="metric-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-lg">
              <TrendingUp className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                {subscriptions.filter(s => s.plan_type === "Enterprise").length}
              </p>
              <p className="text-sm text-slate-500">Enterprise</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Subscriptions Table */}
      {subscriptions.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <CreditCard className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No subscriptions yet</h3>
            <p className="text-slate-500 mb-4">Convert your first sprint to a subscription</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clinic</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Contract</TableHead>
                  <TableHead className="text-right">Monthly Value</TableHead>
                  <TableHead>Renewal</TableHead>
                  <TableHead>Rep</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map((sub) => (
                  <TableRow key={sub.id} data-testid={`subscription-row-${sub.id}`}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{sub.clinic_name}</p>
                        <p className="text-sm text-slate-500">{sub.branch_count} branch(es)</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPlanBadgeClass(sub.plan_type)}>
                        {sub.plan_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{sub.contract_type}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(sub.monthly_value)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(sub.renewal_date)}
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-500">{sub.rep_name}</TableCell>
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
