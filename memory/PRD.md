# Nyra Sales Command Center - PRD

## Original Problem Statement
Build a comprehensive CRM system for clinic/healthcare sales teams with:
- 3 User Roles: Admin (Founder), Sales Rep, Operations
- Core Modules: Lead Database, Kanban Sales Pipeline, Sprint Tracking (15-day trials), Subscription Management, Performance Tracking, Gamification
- Admin Command Center Dashboard with metrics
- Daily War Room Dashboard
- Mobile-first design for sales reps

## User Choices
- JWT-based custom authentication
- MongoDB database
- Sample data included
- Browser's native Web Speech API for voice input
- Light clean theme (design agent decided)
- User's company logo (blue N with headset)

## User Personas
1. **Admin (Founder)**: Full visibility - all leads, pipeline, rep performance, revenue metrics
2. **Sales Rep**: Field representatives - add leads, track visits, update pipeline, log activities
3. **Operations**: Manage sprints, clinic onboarding (future)

## Core Requirements
- Lead Database with clinic info, status tracking
- Visual Kanban pipeline with drag-and-drop
- 15-day sprint trial management with metrics
- Subscription management (Micro/Small/Growth/Enterprise)
- Gamification with points system
- Automation alerts (sprint ending, renewal, inactive leads)

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Recharts
- **Backend**: FastAPI + Motor (async MongoDB driver)
- **Database**: MongoDB
- **Auth**: JWT with bcrypt password hashing
- **Design**: Plus Jakarta Sans + Inter fonts, Light theme, Lucide icons

## What's Been Implemented (March 8, 2026)

### Backend APIs
- [x] Auth: Register, Login, JWT authentication
- [x] Users: List, sales reps endpoint
- [x] Leads: Full CRUD, status updates, filtering
- [x] Activities: Log activities with points, timeline
- [x] Sprints: Create, update, metrics tracking
- [x] Subscriptions: Create, list with MRR calculation
- [x] Leaderboard: Points-based ranking
- [x] Dashboard: Stats, funnel, rep performance
- [x] War Room: Daily team performance (admin-only)
- [x] Alerts: Sprint ending, renewal, inactive leads
- [x] Seed Data: 5 users, 10 leads, activities, sprints, subscriptions

### Frontend Pages
- [x] Login/Register with demo credentials
- [x] Dashboard with metrics cards, sales funnel chart, leaderboard
- [x] Leads list with search, filter, CRUD
- [x] Lead detail page with activity timeline
- [x] Lead form with voice-to-text, location tagging
- [x] Kanban Pipeline with drag-and-drop
- [x] Sprints management with progress tracking
- [x] Subscriptions with MRR summary
- [x] Leaderboard with points guide
- [x] War Room (admin-only) with team performance table
- [x] Alerts page with priority indicators
- [x] Responsive design with sidebar + mobile nav

### Features
- [x] Role-based access control
- [x] Gamification points system
- [x] Voice-to-text notes (Web Speech API)
- [x] Location tagging (Geolocation API)
- [x] Real-time data refresh
- [x] Toast notifications

## Backlog

### P0 (Critical)
- All critical features implemented

### P1 (High Priority)
- Doctor WhatsApp integration
- Call analytics integration
- Enhanced mobile bottom navigation
- Push notifications

### P2 (Medium Priority)
- AI sales assistant
- Predictive lead scoring
- Bulk lead import/export
- Advanced reporting

## Next Tasks
1. WhatsApp integration for doctor communication
2. Real-time notifications system
3. Enhanced mobile experience with native-like gestures
4. Export functionality for leads and reports
5. Advanced analytics and forecasting
