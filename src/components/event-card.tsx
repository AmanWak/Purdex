import Link from "next/link";
import { format } from "date-fns";
import type { Event } from "@/types/event";

interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const date = new Date(event.startTime);

  const experienceLabel =
    event.experience === "virtual"
      ? "Virtual"
      : event.experience === "hybrid"
        ? "Hybrid"
        : "In-Person";

  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex border-b border-border transition-colors hover:bg-card"
    >
      {/* Gold left bar */}
      <div className="w-1 shrink-0 bg-gold transition-all group-hover:w-1.5" />

      <div className="flex flex-1 gap-4 py-3 pl-4 pr-2">
        {/* Date column */}
        <div className="flex w-16 shrink-0 flex-col items-center justify-center">
          <span className="font-mono text-[10px] uppercase tracking-wider text-gold-dim">
            {format(date, "MMM")}
          </span>
          <span className="font-serif text-2xl leading-tight text-foreground">
            {format(date, "d")}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {format(date, "h:mm a")}
          </span>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 py-0.5">
          <h3 className="font-serif text-base leading-snug text-foreground transition-colors group-hover:text-gold line-clamp-2">
            {event.title}
          </h3>

          {event.locationName && (
            <div className="mt-1 flex items-center gap-1 text-muted-foreground">
              <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              <span className="truncate font-mono text-xs">
                {event.locationName}
              </span>
            </div>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            <span
              className={`inline-flex items-center rounded-none px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider border ${
                event.experience === "virtual"
                  ? "border-blue-500/50 text-blue-400"
                  : event.experience === "hybrid"
                    ? "border-purple-500/50 text-purple-400"
                    : "border-gold/50 text-gold-dim"
              }`}
            >
              {experienceLabel}
            </span>
            {event.isFree && (
              <span className="inline-flex items-center rounded-none border border-emerald-500/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                Free
              </span>
            )}
            {event.categories.slice(0, 2).map((cat) => (
              <span
                key={`${cat.type}-${cat.name}`}
                className="inline-flex items-center rounded-none border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
              >
                {cat.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
