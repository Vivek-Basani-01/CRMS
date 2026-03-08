import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Auth helpers
export function getAuthToken() {
  return localStorage.getItem("nyra_token");
}

export function setAuthToken(token) {
  localStorage.setItem("nyra_token", token);
}

export function removeAuthToken() {
  localStorage.removeItem("nyra_token");
}

export function getUser() {
  const user = localStorage.getItem("nyra_user");
  return user ? JSON.parse(user) : null;
}

export function setUser(user) {
  localStorage.setItem("nyra_user", JSON.stringify(user));
}

export function removeUser() {
  localStorage.removeItem("nyra_user");
}

export function logout() {
  removeAuthToken();
  removeUser();
  window.location.href = "/login";
}

// API helpers
export function authHeaders() {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Status helpers
export const LEAD_STATUSES = [
  { value: "new_lead", label: "New Lead", color: "status-new" },
  { value: "contacted", label: "Contacted", color: "status-contacted" },
  { value: "meeting_scheduled", label: "Meeting Scheduled", color: "status-meeting" },
  { value: "pitch_delivered", label: "Pitch Delivered", color: "status-pitch" },
  { value: "sprint_offered", label: "Sprint Offered", color: "status-sprint-offered" },
  { value: "sprint_started", label: "Sprint Started", color: "status-sprint-started" },
  { value: "sprint_completed", label: "Sprint Completed", color: "status-sprint-completed" },
  { value: "subscription_closed", label: "Subscription Closed", color: "status-subscription" },
  { value: "lost", label: "Lost", color: "status-lost" },
];

export const PIPELINE_STAGES = [
  { id: "new_lead", title: "New Leads" },
  { id: "contacted", title: "First Contact" },
  { id: "meeting_scheduled", title: "Doctor Meeting" },
  { id: "pitch_delivered", title: "Pitch Delivered" },
  { id: "sprint_offered", title: "Sprint Offered" },
  { id: "sprint_started", title: "Sprint Started" },
  { id: "sprint_completed", title: "Sprint Review" },
  { id: "subscription_closed", title: "Subscription Closed" },
  { id: "lost", title: "Lost" },
];

export const SPECIALIZATIONS = [
  "Dental",
  "General",
  "Ortho",
  "Dermatology",
  "Pediatrics",
  "Cardiology",
  "ENT",
  "Ophthalmology",
  "Other",
];

export const LEAD_SOURCES = [
  "Walk-in",
  "Referral",
  "Google",
  "Practo",
  "JustDial",
  "Cold Call",
  "LinkedIn",
  "Other",
];

export const PLAN_TYPES = ["Micro", "Small", "Growth", "Enterprise"];

export const CONTRACT_TYPES = ["Monthly", "Quarterly", "Half-Year", "Yearly"];

export function getStatusLabel(status) {
  const found = LEAD_STATUSES.find((s) => s.value === status);
  return found ? found.label : status;
}

export function getStatusColor(status) {
  const found = LEAD_STATUSES.find((s) => s.value === status);
  return found ? found.color : "status-new";
}

// Date helpers
export function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num) {
  if (num >= 10000000) {
    return (num / 10000000).toFixed(1) + " Cr";
  } else if (num >= 100000) {
    return (num / 100000).toFixed(1) + " L";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + " K";
  }
  return num.toString();
}

// Gamification helpers
export const POINTS_CONFIG = {
  clinic_visit: 1,
  doctor_meeting: 3,
  pitch_delivered: 5,
  sprint_sold: 20,
  subscription_closed: 50,
  enterprise_deal: 100,
};

export function getActivityPoints(activityType) {
  return POINTS_CONFIG[activityType] || 0;
}
