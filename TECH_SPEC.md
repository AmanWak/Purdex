# Purdex — Technical Specification

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                    Vercel                         │
│  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  Next.js App  │  │   Cron Jobs              │  │
│  │  (SSR + API)  │  │   every 6/12/24h         │  │
│  │               │  │   POST /api/ingest       │  │
│  └──────┬───────┘  └──────────┬───────────────┘  │
│         │                      │                  │
│         │    ┌─────────────────┘                  │
│         │    │                                    │
│         ▼    ▼                                    │
│  ┌──────────────┐                                │
│  │  Supabase     │                                │
│  │  PostgreSQL   │                                │
│  └──────────────┘                                │
└─────────────────────────────────────────────────┘
         ▲
         │ Ingestion pulls from:
         │
    ┌────┴────────────────────────────┐
    │ events.purdue.edu/api/2/        │ ← Localist API (JSON)
    │ ag.purdue.edu/events/_data/     │ ← Ag College (JSON/RSS)
    │ cco.purdue.edu/calendar/        │ ← Career Services (HTML)
    │ cs.purdue.edu/calendar/          │ ← CS Dept (HTML)
    │ polytechnic.purdue.edu/events   │ ← Polytechnic (HTML)
    │ pharmacy.purdue.edu/events/     │ ← Pharmacy (HTML)
    │ lu.ma/user/purduehackers        │ ← Purdue Hackers (Luma)
    └─────────────────────────────────┘
```

## Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | Next.js 14+ (App Router) | Full-stack, SSR, API routes, Vercel-native |
| Language | TypeScript | Type safety across frontend + backend |
| Database | PostgreSQL (Supabase) | Full-text search, JSONB, arrays, free tier |
| ORM | Drizzle ORM | Lightweight, type-safe, SQL-close |
| Styling | Tailwind CSS + shadcn/ui | Consistent, accessible, fast to build |
| Calendar | FullCalendar (React) | Mature, month/week/day/list views built-in |
| Data Fetching | TanStack Query | Caching, stale-while-revalidate, infinite scroll |
| HTML Scraping | Cheerio | Lightweight, no browser needed for static HTML |
| Deployment | Vercel | Free tier, cron jobs, zero-config Next.js |

## Database Schema

### `events` table
```sql
CREATE TABLE events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id       TEXT NOT NULL,
  source          TEXT NOT NULL,          -- "localist", "ag_college", "cco", "cs_dept", etc.
  title           TEXT NOT NULL,
  description     TEXT,                   -- plain text
  description_html TEXT,                  -- original HTML
  start_time      TIMESTAMPTZ NOT NULL,
  end_time        TIMESTAMPTZ,
  all_day         BOOLEAN DEFAULT false,
  location_name   TEXT,
  room            TEXT,
  address         TEXT,
  latitude        DOUBLE PRECISION,
  longitude       DOUBLE PRECISION,
  experience      TEXT CHECK (experience IN ('inperson', 'virtual', 'hybrid')),
  url             TEXT,                   -- link to original event page
  image_url       TEXT,
  is_free         BOOLEAN DEFAULT true,
  ticket_url      TEXT,
  ticket_cost     TEXT,
  tags            TEXT[],
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),

  CONSTRAINT unique_source_event UNIQUE(source, source_id)
);

-- Full-text search index
CREATE INDEX events_search_idx ON events
  USING GIN (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '')));

-- Date range queries
CREATE INDEX events_start_time_idx ON events (start_time);
CREATE INDEX events_source_idx ON events (source);
```

### `event_categories` table
```sql
CREATE TABLE event_categories (
  id              SERIAL PRIMARY KEY,
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  category_type   TEXT NOT NULL,          -- "department", "topic", "audience", "event_type"
  category_name   TEXT NOT NULL,
  category_id     TEXT                    -- source system's ID
);

CREATE INDEX event_categories_lookup_idx ON event_categories (category_type, category_name);
CREATE INDEX event_categories_event_idx ON event_categories (event_id);
```

### `scrape_logs` table
```sql
CREATE TABLE scrape_logs (
  id              SERIAL PRIMARY KEY,
  source          TEXT NOT NULL,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  events_found    INTEGER DEFAULT 0,
  events_created  INTEGER DEFAULT 0,
  events_updated  INTEGER DEFAULT 0,
  status          TEXT CHECK (status IN ('running', 'success', 'error', 'partial')),
  error_message   TEXT
);
```

## Project File Structure

```
purdex/
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── drizzle.config.ts
├── vercel.json                          # Cron job config
├── .env.local                           # DATABASE_URL, CRON_SECRET
│
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root layout, nav, Purdue branding
│   │   ├── page.tsx                     # Home: event list + search + filters
│   │   ├── calendar/
│   │   │   └── page.tsx                 # FullCalendar view
│   │   ├── events/
│   │   │   └── [id]/
│   │   │       └── page.tsx             # Event detail page (SSR)
│   │   └── api/
│   │       ├── events/
│   │       │   └── route.ts             # GET: search/filter/paginate events
│   │       ├── ingest/
│   │       │   └── route.ts             # POST: trigger ingestion (CRON_SECRET protected)
│   │       └── cron/
│   │           └── route.ts             # Vercel cron endpoint
│   │
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.ts                 # Drizzle client
│   │   │   ├── schema.ts               # Drizzle table definitions
│   │   │   └── migrations/             # SQL migration files
│   │   ├── ingestion/
│   │   │   ├── types.ts                 # IngestResult interface, shared types
│   │   │   ├── localist.ts              # Localist API fetcher + transformer
│   │   │   ├── ag-college.ts            # Agriculture JSON feed ingestor
│   │   │   ├── cco.ts                   # CCO Career Services HTML scraper
│   │   │   ├── cs-dept.ts               # CS Department HTML scraper
│   │   │   ├── polytechnic.ts           # Polytechnic Drupal scraper
│   │   │   └── registry.ts             # All ingestors registered here
│   │   └── utils.ts                     # Date formatting, text sanitization
│   │
│   ├── components/
│   │   ├── event-card.tsx
│   │   ├── event-list.tsx
│   │   ├── calendar-view.tsx
│   │   ├── search-bar.tsx
│   │   ├── filter-sidebar.tsx
│   │   ├── filter-chip.tsx
│   │   ├── date-range-picker.tsx
│   │   ├── nav.tsx
│   │   └── footer.tsx
│   │
│   ├── hooks/
│   │   ├── use-events.ts               # TanStack Query hook
│   │   └── use-filters.ts              # URL search params state
│   │
│   └── types/
│       └── event.ts                     # Shared Event type
│
└── scripts/
    ├── seed.ts                          # One-time initial data load
    └── migrate.ts                       # Run Drizzle migrations
```

## Ingestion Pipeline

### Interface
```typescript
interface EventIngestor {
  source: string;
  ingest(): Promise<IngestResult>;
}

interface IngestResult {
  eventsFound: number;
  eventsCreated: number;
  eventsUpdated: number;
  errors: string[];
}
```

### Localist Ingestor (Primary — covers 17 departments)
1. Paginate `GET /api/2/events?pp=100&page=N&days=90`
2. For each event, transform Localist JSON → internal schema
3. Upsert with `INSERT ... ON CONFLICT (source, source_id) DO UPDATE`
4. Extract categories from `filters` object → `event_categories`
5. Log to `scrape_logs`

### Agriculture Ingestor
1. Fetch `ag.purdue.edu/events/_data/current-live.json`
2. Transform JSON → internal schema
3. Upsert, checking for duplicates against Localist events (same title + date)

### HTML Scrapers (CCO, CS, Polytechnic, Pharmacy)
1. Fetch HTML with `fetch()`
2. Parse with Cheerio
3. Extract event data from page-specific selectors
4. Transform → internal schema, upsert

### Cron Schedule
```json
// vercel.json
{
  "crons": [
    { "path": "/api/cron", "schedule": "0 */6 * * *" }
  ]
}
```

The cron endpoint runs all ingestors sequentially, logging results per source.

## API Design

### `GET /api/events`

Query parameters:
| Param | Type | Description |
|-------|------|-------------|
| `q` | string | Full-text search query |
| `category` | string | Category name filter |
| `department` | string | Department/college filter |
| `source` | string | Source system filter |
| `experience` | string | inperson/virtual/hybrid |
| `startDate` | ISO date | Events starting after this date |
| `endDate` | ISO date | Events starting before this date |
| `free` | boolean | Free events only |
| `page` | number | Page number (default 1) |
| `limit` | number | Results per page (default 20, max 100) |

Response:
```json
{
  "events": [
    {
      "id": "uuid",
      "title": "...",
      "startTime": "2026-03-15T14:00:00Z",
      "endTime": "2026-03-15T16:00:00Z",
      "locationName": "WALC 1055",
      "experience": "inperson",
      "categories": [
        { "type": "department", "name": "Engineering" },
        { "type": "event_type", "name": "Lectures and Seminars" }
      ],
      "url": "https://events.purdue.edu/event/...",
      "imageUrl": "...",
      "isFree": true
    }
  ],
  "total": 342,
  "page": 1,
  "totalPages": 18
}
```

## Frontend Architecture

### State Management
- **Filters:** URL search params as single source of truth (`useSearchParams`)
- **Data:** TanStack Query with stale-while-revalidate
- **Calendar range:** FullCalendar manages visible range, triggers API fetch on navigation

### Key Component Interactions
```
page.tsx (Home)
├── SearchBar → updates ?q= in URL
├── FilterSidebar → updates ?category=, ?department=, etc. in URL
└── EventList
    ├── useEvents(filters) → GET /api/events?...
    └── EventCard[] → click navigates to /events/[id]

calendar/page.tsx
├── FilterSidebar (shared)
└── CalendarView
    ├── FullCalendar → onDatesSet → fetches events for range
    └── click event → navigates to /events/[id]
```

## Deployment

### Environment Variables
```
DATABASE_URL=postgresql://...@db.supabase.co:5432/postgres
CRON_SECRET=<random-secret-for-ingest-endpoint>
NEXT_PUBLIC_APP_URL=https://purdex.vercel.app
```

### Vercel Configuration
- Framework: Next.js (auto-detected)
- Build: `next build`
- Cron: every 6 hours via `vercel.json`
- Edge functions: not needed (standard serverless sufficient)

## Error Handling
- Each ingestor catches its own errors and returns partial results
- Failed ingestion for one source doesn't block others
- `scrape_logs` records status per source per run
- API routes return proper HTTP status codes (400 for bad params, 500 for DB errors)

## Security
- `/api/ingest` protected by `CRON_SECRET` header check
- No user-generated content in MVP (no XSS risk)
- Parameterized queries via Drizzle ORM (no SQL injection)
- Rate limiting on API routes via Vercel's built-in protection
- Attribution footer: "Not affiliated with Purdue University"
