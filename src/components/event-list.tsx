"use client";

import { useEvents } from "@/hooks/use-events";
import { useFilters } from "@/hooks/use-filters";
import { EventCard } from "./event-card";
import { SearchBar } from "./search-bar";
import { FilterSidebar } from "./filter-sidebar";
import { Suspense } from "react";

function EventListInner() {
  const { filters, setFilter, clearFilters, hasActiveFilters } = useFilters();
  const { data, isLoading, isError } = useEvents(filters);

  const currentPage = parseInt(filters.page) || 1;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Sidebar */}
      <div className="w-full shrink-0 lg:w-64">
        <FilterSidebar
          filters={filters}
          setFilter={setFilter}
          clearFilters={clearFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 space-y-4">
        <SearchBar
          value={filters.q}
          onChange={(v) => setFilter("q", v)}
        />

        {isLoading && (
          <div className="py-12 text-center font-mono text-sm text-gold-dim">
            Loading events...
          </div>
        )}

        {isError && (
          <div className="py-12 text-center text-destructive">
            Failed to load events. Please try again.
          </div>
        )}

        {data && data.events.length === 0 && (
          <div className="py-12 text-center font-mono text-sm text-muted-foreground">
            No events found. Try adjusting your filters.
          </div>
        )}

        {data && data.events.length > 0 && (
          <>
            <p className="font-mono text-sm text-gold-dim">
              {data.total} event{data.total !== 1 ? "s" : ""} found
            </p>

            <div className="border-t-2 border-gold">
              {data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {/* Pagination */}
            {data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  onClick={() =>
                    setFilter("page", String(currentPage - 1))
                  }
                  disabled={currentPage <= 1}
                  className="rounded-none border border-gold/30 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-foreground transition-colors hover:border-gold hover:bg-gold hover:text-black disabled:opacity-30 disabled:hover:border-gold/30 disabled:hover:bg-transparent disabled:hover:text-foreground"
                >
                  Prev
                </button>
                <span className="font-mono text-xs text-muted-foreground">
                  {currentPage} / {data.totalPages}
                </span>
                <button
                  onClick={() =>
                    setFilter("page", String(currentPage + 1))
                  }
                  disabled={currentPage >= data.totalPages}
                  className="rounded-none border border-gold/30 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-foreground transition-colors hover:border-gold hover:bg-gold hover:text-black disabled:opacity-30 disabled:hover:border-gold/30 disabled:hover:bg-transparent disabled:hover:text-foreground"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function EventList() {
  return (
    <Suspense fallback={<div className="py-12 text-center font-mono text-sm text-gold-dim">Loading...</div>}>
      <EventListInner />
    </Suspense>
  );
}
