# Purdex — Product Requirements Document

## Overview
Purdex is a comprehensive Purdue University events aggregator that consolidates events from across all colleges, departments, and organizations into a single searchable, filterable calendar. It serves as the "one-stop shop" for Purdue students to discover everything happening on campus.

## Problem Statement
Purdue events are fragmented across 15+ different websites, each with different formats, navigation, and update schedules. Students miss opportunities because:
- No single place shows all campus events
- Individual department calendars are hard to find and rarely checked
- Student org events (BoilerLink) require authentication and separate browsing
- Career fairs, hackathons, seminars, and social events all live on different platforms

## Target Users
- **Primary:** Purdue students (undergrad and graduate) looking for events to attend
- **Secondary:** Faculty/staff seeking campus activities, prospective students exploring campus life

## Core Features (MVP)

### 1. Event Aggregation Engine
- Ingest events from **all available Purdue sources** on a recurring schedule
- Deduplicate events that appear across multiple sources
- Normalize data into a consistent format (title, date/time, location, category, source URL)
- **Sources (Tier 1 — API):** events.purdue.edu Localist API (17 departments)
- **Sources (Tier 2 — Feeds):** Agriculture College JSON/RSS feeds
- **Sources (Tier 3 — Scraping):** CCO Career Services, CS Department, Polytechnic, Pharmacy, Honors College

### 2. Calendar View
- Interactive calendar with month, week, day, and list views
- Click any event to see full details
- Color-coding by category/source
- Navigate between months seamlessly
- Fetches events for the visible date range only

### 3. List View
- Scrollable, paginated list of upcoming events
- Event cards showing: title, date/time, location, category badges, virtual/in-person indicator
- "Load more" or infinite scroll pagination
- Default sort by date (soonest first)

### 4. Search
- Full-text search across event titles and descriptions
- Debounced input (300ms) for responsive feel
- Search results highlighted or ranked by relevance
- Powered by PostgreSQL full-text search

### 5. Filters
- **Category:** Lectures/Seminars, Career, Social, Sports, Arts, Research, etc.
- **Department/College:** Engineering, Science, Business, Liberal Arts, etc.
- **Experience:** In-person, Virtual, Hybrid
- **Date Range:** Custom start/end date picker
- **Free/Paid:** Toggle
- All filters reflected in URL (shareable filtered views)
- Multiple filters combinable (AND logic)

### 6. Event Detail Page
- Full description (with HTML formatting preserved)
- Date, time, location with map link
- Category and department tags
- Link to original source
- "Add to Calendar" (.ics download)
- SSR for SEO and link sharing

## Non-Functional Requirements

### Performance
- Home page loads in < 2 seconds
- Search results return in < 500ms
- Calendar view transitions feel instant (cached data)

### Reliability
- Ingestion failures for one source don't block others
- Scrape logs track success/failure for monitoring
- Stale events (past dates) automatically excluded from default views

### Data Freshness
- Tier 1 sources (Localist API): refreshed every 6 hours
- Tier 2 sources (feeds): refreshed every 12 hours
- Tier 3 sources (scrapers): refreshed every 24 hours

### Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigable calendar
- Screen reader friendly event cards
- Responsive design (mobile-first)

## Out of Scope (MVP)
- User accounts / authentication
- Saved/favorited events
- Push notifications
- Event submission by users
- BoilerLink integration (requires auth — blocked)
- Email digests
- Native mobile app

## Success Metrics
- Number of unique events aggregated (target: 200+ active at any time)
- Source coverage (target: 10+ distinct sources)
- Page load time < 2s
- User engagement: pages per session, return visits

## Future Phases

### Phase 2: Enhanced Coverage + UX
- BoilerLink integration (if public access becomes available or via partnership)
- Fuzzy deduplication across sources
- Dark mode
- Mobile-optimized views
- "Add to Calendar" for Google/Apple/Outlook

### Phase 3: Community Features
- User accounts (Purdue SSO if feasible)
- Save/bookmark events
- Personalized feed based on interests
- Student-submitted events
- Weekly email digest
- Push notifications for saved event reminders
