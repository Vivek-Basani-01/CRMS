import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  API_URL, 
  authHeaders, 
  SPECIALIZATIONS,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mic, MicOff, MapPin } from "lucide-react";

export default function LeadFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [formData, setFormData] = useState({
    clinic_name: "",
    doctor_name: "",
    specialization: "",
    phone_number: "",
    address: "",
    area: "",
    city: "",
    monthly_appointments: 0,
    num_branches: 1,
    lead_source: "",
    status: "new_lead",
    notes: "",
  });

  useEffect(() => {
    if (isEditing) {
      fetchLead();
    }
  }, [id]);

  const fetchLead = async () => {
    try {
      const response = await fetch(`${API_URL}/leads/${id}`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Failed to fetch lead");
      const data = await response.json();
      setFormData(data);
    } catch (error) {
      toast.error("Failed to load lead");
      navigate("/leads");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = isEditing ? `${API_URL}/leads/${id}` : `${API_URL}/leads`;
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to save lead");
      }

      toast.success(isEditing ? "Lead updated successfully" : "Lead created successfully");
      navigate("/leads");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Voice-to-text using Web Speech API
  const toggleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error("Voice input not supported in this browser");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';

    if (!isRecording) {
      setIsRecording(true);
      recognition.start();

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setFormData((prev) => ({
          ...prev,
          notes: prev.notes + (prev.notes ? " " : "") + transcript,
        }));
        setIsRecording(false);
      };

      recognition.onerror = () => {
        setIsRecording(false);
        toast.error("Voice recognition failed");
      };

      recognition.onend = () => {
        setIsRecording(false);
      };
    }
  };

  // Get current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Using reverse geocoding (basic approach)
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          
          if (data.address) {
            setFormData((prev) => ({
              ...prev,
              address: data.display_name?.split(",").slice(0, 3).join(",") || prev.address,
              area: data.address.suburb || data.address.neighbourhood || prev.area,
              city: data.address.city || data.address.town || prev.city,
            }));
            toast.success("Location added");
          }
        } catch (error) {
          toast.error("Failed to get address");
        }
      },
      () => {
        toast.error("Failed to get location");
      }
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="lead-form-page">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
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
            {isEditing ? "Edit Lead" : "Add New Lead"}
          </h1>
          <p className="text-slate-500 text-sm">
            {isEditing ? "Update clinic information" : "Enter clinic details to add a new lead"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Clinic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="clinic_name">Clinic Name *</Label>
                <Input
                  id="clinic_name"
                  value={formData.clinic_name}
                  onChange={(e) => handleChange("clinic_name", e.target.value)}
                  required
                  className="form-input"
                  data-testid="clinic-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="doctor_name">Doctor Name *</Label>
                <Input
                  id="doctor_name"
                  value={formData.doctor_name}
                  onChange={(e) => handleChange("doctor_name", e.target.value)}
                  required
                  className="form-input"
                  data-testid="doctor-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization *</Label>
                <Select 
                  value={formData.specialization} 
                  onValueChange={(v) => handleChange("specialization", v)}
                >
                  <SelectTrigger className="form-input" data-testid="specialization-select">
                    <SelectValue placeholder="Select specialization" />
                  </SelectTrigger>
                  <SelectContent>
                    {SPECIALIZATIONS.map((spec) => (
                      <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone_number">Phone Number *</Label>
                <Input
                  id="phone_number"
                  value={formData.phone_number}
                  onChange={(e) => handleChange("phone_number", e.target.value)}
                  required
                  className="form-input"
                  data-testid="phone-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="monthly_appointments">Monthly Appointments</Label>
                  <Input
                    id="monthly_appointments"
                    type="number"
                    value={formData.monthly_appointments}
                    onChange={(e) => handleChange("monthly_appointments", parseInt(e.target.value) || 0)}
                    className="form-input"
                    data-testid="monthly-appointments-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="num_branches">Number of Branches</Label>
                  <Input
                    id="num_branches"
                    type="number"
                    min={1}
                    value={formData.num_branches}
                    onChange={(e) => handleChange("num_branches", parseInt(e.target.value) || 1)}
                    className="form-input"
                    data-testid="branches-input"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Location & Source */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Location & Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="address">Address</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={getCurrentLocation}
                    className="text-primary"
                    data-testid="get-location-btn"
                  >
                    <MapPin className="h-4 w-4 mr-1" />
                    Get Location
                  </Button>
                </div>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className="form-input"
                  data-testid="address-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="area">Area</Label>
                  <Input
                    id="area"
                    value={formData.area}
                    onChange={(e) => handleChange("area", e.target.value)}
                    className="form-input"
                    data-testid="area-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                    required
                    className="form-input"
                    data-testid="city-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lead_source">Lead Source *</Label>
                <Select 
                  value={formData.lead_source} 
                  onValueChange={(v) => handleChange("lead_source", v)}
                >
                  <SelectTrigger className="form-input" data-testid="lead-source-select">
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_SOURCES.map((source) => (
                      <SelectItem key={source} value={source}>{source}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {isEditing && (
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(v) => handleChange("status", v)}
                  >
                    <SelectTrigger className="form-input" data-testid="status-select">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STATUSES.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="notes">Notes</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={toggleVoiceInput}
                    className={isRecording ? "text-red-500" : "text-primary"}
                    data-testid="voice-input-btn"
                  >
                    {isRecording ? (
                      <>
                        <div className="recording-indicator mr-2" />
                        Recording...
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 mr-1" />
                        Voice Input
                      </>
                    )}
                  </Button>
                </div>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  placeholder="Add notes about this lead..."
                  className="form-input min-h-[100px]"
                  data-testid="notes-textarea"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 mt-6">
          <Button 
            type="button" 
            variant="outline"
            onClick={() => navigate("/leads")}
            data-testid="cancel-btn"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            className="btn-primary"
            disabled={saving}
            data-testid="save-lead-btn"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Update Lead"
            ) : (
              "Add Lead"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
