# Nyra Sales Command Center - PRD

## Original Problem Statement
Build a comprehensive CRM system for clinic/healthcare sales teams with:
- 3 User Roles: Admin (Founder), Sales Rep, Operations
- Core Modules: Lead Database, Kanban Sales Pipeline, Sprint Tracking, Subscription Management
- Sales Target Engine with monthly targets per rep
- Subscription tier targets (Micro, Small, Growth, Enterprise)
- Revenue Command Center
- Daily War Room Dashboard with color indicators
- Territory tracking

## User Choices
- JWT-based custom authentication
- MongoDB database
- Sample data with 5 sales reps and targets
- Browser's native Web Speech API for voice input
- Light clean theme
- User's company logo (blue N with headset)

## User Personas
1. **Admin (Founder)**: Full visibility, target management, revenue tracking
2. **Sales Rep**: Field reps - see own performance, targets, gaps
3. **Operations**: Manage sprints, clinic onboarding

## What's Been Implemented (March 10, 2026)

### Phase 1: Core CRM (Completed)
- [x] Lead Database with CRUD, status tracking
- [x] Visual Kanban pipeline with drag-and-drop
- [x] 15-day sprint trial management
- [x] Subscription management
- [x] Gamification with points system
- [x] Leaderboard

### Phase 2: Sales Target Engine (Completed)
- [x] **Sales Target Manager** - Admin can set monthly targets per rep:
  - Daily visits target
  - Monthly meetings, pitches, sprints, subscriptions targets
  - Subscription tier targets (Micro, Small, Growth, Enterprise)
  - Revenue targets
- [x] **My Performance Dashboard** (Sales Rep view):
  - Progress bars for all KPIs
  - Subscription mix tracking by tier
  - Target gap analysis ("What you need to close")
  - Projected MRR
- [x] **Enhanced War Room** (Admin view):
  - Color-coded status indicators (green/yellow/red)
  - Performance alerts for underperforming reps
  - Territory assignments
  - Target vs actual comparisons
- [x] **Revenue Command Center** (Admin view):
  - Revenue target vs achieved
  - Deals by tier pie chart
  - Subscription Pricing Matrix (₹5,500-₹22,000/mo)
  - Subscription Matrix Tracking
- [x] **Territory Tracking**:
  - 12 Hyderabad territories defined
  - Rep-territory assignments
  - Lead area tracking

### Subscription Tier Pricing (from PDF)
- Micro: ₹5,500/mo (≤300 appointments)
- Small: ₹9,000/mo (≤600 appointments)
- Growth: ₹16,500/mo (≤1000 appointments)
- Enterprise: ₹22,000/mo (≤1500 appointments)

### Phase 3: User Management (Completed - March 10, 2026)
- [x] **User Management Page** - Admin can create/edit/delete users
- [x] User creation form with name, email, password, role, territory
- [x] Password reset functionality
- [x] Territory assignment
- [x] Role-based badges (Admin, Sales Rep, Operations)

### Bug Fixes (March 10, 2026)
- [x] Fixed login demo credentials (was showing non-existent rep1@nyra.com)
- [x] Fixed "body stream already read" error in login error handling
- [x] User Management Select component now properly handles empty/unselected state

### Pre-Deployment Testing (March 10, 2026)
- [x] **Backend Tests:** 34/34 passed (100%)
- [x] **Frontend E2E:** All major flows verified
- [x] **Authentication:** Admin & Sales Rep login/logout working
- [x] **Role-Based Access:** Admin pages blocked for sales reps (403)
- [x] **CRUD Operations:** Leads, Users, Targets, Sprints, Subscriptions all working
- [x] **Dashboards:** War Room, Revenue Center, My Performance all loading correctly
- [x] Test file: /app/backend/tests/test_nyra_crm.py

### Demo Credentials
- Admin: admin@nyra.com / admin123
- Sales Reps: prudhvi@nyra.com, prem@nyra.com, bharat@nyra.com, ram@nyra.com, joshi@nyra.com (all use password: rep123)

### API Endpoints Added
- POST/GET/PUT/DELETE /api/targets - Target management
- GET /api/targets/current/{rep_id} - Current month target
- GET /api/performance/{rep_id} - Detailed performance with progress
- GET /api/dashboard/war-room-enhanced - Enhanced war room
- GET /api/performance-alerts - Low activity alerts
- GET /api/dashboard/revenue-command - Revenue center data
- GET /api/territories - Territory list
- PUT /api/users/{id}/territory - Assign territory

## Backlog

### P1 (High Priority)
- Doctor WhatsApp integration
- Call analytics integration
- Push notifications for alerts
- Bulk target import/export

### P2 (Medium Priority)
- AI sales assistant
- Predictive lead scoring
- Advanced territory analytics
- Historical performance trends

## Next Tasks
1. Voice-to-text notes using browser's Web Speech API (from initial requirements)
2. WhatsApp integration for doctor communication
3. Automated daily report emails
4. Advanced forecasting based on pipeline
5. Territory penetration analytics

## Earlier User Requirements Not Yet Implemented
- Voice-to-text for notes using Web Speech API
