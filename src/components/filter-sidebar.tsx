"use client";

import type { Filters } from "@/hooks/use-filters";

interface FilterSidebarProps {
  filters: Filters;
  setFilter: (key: keyof Filters, value: string) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
}

const EXPERIENCE_OPTIONS = [
  { value: "", label: "All" },
  { value: "inperson", label: "In-Person" },
  { value: "virtual", label: "Virtual" },
  { value: "hybrid", label: "Hybrid" },
];

const SOURCE_OPTIONS = [
  { value: "", label: "All Sources" },
  { value: "localist", label: "Purdue Events (Official)" },
  { value: "boilerlink", label: "Student Orgs (BoilerLink)" },
  { value: "datamine", label: "The Data Mine" },
  { value: "purdue_innovates", label: "Purdue Innovates" },
  { value: "cs_dept", label: "CS Department" },
  { value: "polytechnic", label: "Polytechnic" },
  { value: "ag_college", label: "Agriculture" },
  { value: "pharmacy", label: "Pharmacy" },
];

const CATEGORY_OPTIONS = [
  { value: "", label: "All Categories" },
  { value: "Concerts and Performances", label: "Concerts & Performances" },
  { value: "Dates and Deadlines", label: "Dates & Deadlines" },
  { value: "Exhibits", label: "Exhibits" },
  { value: "Featured", label: "Featured" },
  { value: "Lectures and Seminars", label: "Lectures & Seminars" },
  { value: "Meetings and Conferences", label: "Meetings & Conferences" },
  { value: "Sporting Events", label: "Sporting Events" },
];

const TOPIC_OPTIONS = [
  { value: "", label: "All Topics" },
  { value: "Arts and Culture", label: "Arts & Culture" },
  { value: "Civics Literacy", label: "Civics Literacy" },
  { value: "Entertainment", label: "Entertainment" },
  { value: "Health and Wellness", label: "Health & Wellness" },
  { value: "Research", label: "Research" },
  { value: "Science and Technology", label: "Science & Technology" },
];

const selectClass =
  "w-full rounded-sm border border-gold/20 bg-[oklch(0.10_0.005_85)] px-3 py-2 font-mono text-sm text-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold";

const dateInputClass =
  "w-full rounded-sm border border-gold/20 bg-[oklch(0.10_0.005_85)] px-3 py-2 font-mono text-sm text-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold";

export function FilterSidebar({
  filters,
  setFilter,
  clearFilters,
  hasActiveFilters,
}: FilterSidebarProps) {
  return (
    <aside className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gold-dim">
          Filters
        </h2>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="font-mono text-[10px] uppercase tracking-wider text-gold-dim hover:text-gold"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="border-t border-border" />

      {/* Category */}
      <FilterGroup label="Category">
        <select
          value={filters.category}
          onChange={(e) => setFilter("category", e.target.value)}
          className={selectClass}
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FilterGroup>

      <div className="border-t border-border" />

      {/* Topic */}
      <FilterGroup label="Topic">
        <select
          value={filters.department}
          onChange={(e) => setFilter("department", e.target.value)}
          className={selectClass}
        >
          {TOPIC_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FilterGroup>

      <div className="border-t border-border" />

      {/* Source */}
      <FilterGroup label="Source">
        <select
          value={filters.source}
          onChange={(e) => setFilter("source", e.target.value)}
          className={selectClass}
        >
          {SOURCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FilterGroup>

      <div className="border-t border-border" />

      {/* Experience */}
      <FilterGroup label="Experience">
        <div className="flex flex-wrap gap-2">
          {EXPERIENCE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter("experience", opt.value)}
              className={`rounded-none px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                filters.experience === opt.value
                  ? "bg-gold text-black"
                  : "border border-gold/20 text-muted-foreground hover:border-gold/50 hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </FilterGroup>

      <div className="border-t border-border" />

      {/* Date Range */}
      <FilterGroup label="Date Range">
        <div className="space-y-2">
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilter("startDate", e.target.value)}
            placeholder="Start date"
            className={dateInputClass}
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilter("endDate", e.target.value)}
            placeholder="End date"
            className={dateInputClass}
          />
        </div>
      </FilterGroup>

      <div className="border-t border-border" />

      {/* Free Only */}
      <FilterGroup label="Price">
        <label className="flex items-center gap-2 font-mono text-xs cursor-pointer text-foreground">
          <input
            type="checkbox"
            checked={filters.free === "true"}
            onChange={(e) =>
              setFilter("free", e.target.checked ? "true" : "")
            }
            className="rounded-none border-gold/30 accent-[oklch(0.82_0.12_85)]"
          />
          Free events only
        </label>
      </FilterGroup>
    </aside>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
