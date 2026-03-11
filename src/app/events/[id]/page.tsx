import { db } from "@/lib/db";
import { events, eventCategories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import DOMPurify from "isomorphic-dompurify";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;

  if (!UUID_RE.test(id)) notFound();

  const [event] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  if (!event) notFound();

  const categories = await db
    .select()
    .from(eventCategories)
    .where(eq(eventCategories.eventId, id));

  const start = new Date(event.startTime);
  const end = event.endTime ? new Date(event.endTime) : null;

  // Build .ics content for "Add to Calendar"
  const icsStart = format(start, "yyyyMMdd'T'HHmmss");
  const icsEnd = end ? format(end, "yyyyMMdd'T'HHmmss") : icsStart;
  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `DTSTART:${icsStart}`,
    `DTEND:${icsEnd}`,
    `SUMMARY:${event.title}`,
    event.locationName ? `LOCATION:${event.locationName}` : "",
    event.description
      ? `DESCRIPTION:${event.description.slice(0, 500).replace(/\n/g, "\\n")}`
      : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  const icsDataUrl = `data:text/calendar;charset=utf-8,${encodeURIComponent(icsContent)}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-wider text-gold-dim hover:text-gold transition-colors"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back to events
      </Link>

      {event.imageUrl && isValidImageUrl(event.imageUrl) && (
        <div className="overflow-hidden rounded-sm border-b-2 border-gold">
          <img
            src={event.imageUrl}
            alt={event.title}
            className="w-full object-cover max-h-72"
          />
        </div>
      )}

      <div className="space-y-4">
        <h1 className="font-serif text-3xl tracking-tight text-foreground">{event.title}</h1>

        <div className="flex flex-wrap gap-4 font-mono text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4 text-gold-dim" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
            <span>
              {format(start, "EEEE, MMMM d, yyyy")}
              {!event.allDay && ` at ${format(start, "h:mm a")}`}
              {end && !event.allDay && ` - ${format(end, "h:mm a")}`}
            </span>
          </div>

          {event.locationName && (
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-gold-dim" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              <span>
                {event.locationName}
                {event.room && ` - ${event.room}`}
              </span>
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          {event.experience && (
            <span className="rounded-none border border-gold/50 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-gold-dim">
              {event.experience === "inperson"
                ? "In-Person"
                : event.experience === "virtual"
                  ? "Virtual"
                  : "Hybrid"}
            </span>
          )}
          {event.isFree && (
            <span className="rounded-none border border-emerald-500/50 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
              Free
            </span>
          )}
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="rounded-none border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
            >
              {cat.categoryName}
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <a
            href={icsDataUrl}
            download={`${event.title.slice(0, 30).replace(/[^a-zA-Z0-9]/g, "_")}.ics`}
            className="inline-flex items-center gap-1.5 rounded-none border border-gold/30 px-4 py-2 font-mono text-xs uppercase tracking-wider text-foreground transition-colors hover:border-gold hover:bg-gold hover:text-black"
          >
            Add to Calendar
          </a>
          {event.url && (
            <a
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-none border border-gold/30 px-4 py-2 font-mono text-xs uppercase tracking-wider text-foreground transition-colors hover:border-gold hover:bg-gold hover:text-black"
            >
              View Original
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          )}
        </div>

        {/* Description */}
        {event.descriptionHtml ? (
          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(event.descriptionHtml) }}
          />
        ) : event.description ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {event.description}
          </p>
        ) : null}

        {/* Source attribution */}
        <p className="border-t border-border pt-4 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
          Source: {event.source} &middot; Last updated{" "}
          {event.updatedAt ? format(new Date(event.updatedAt), "MMM d, yyyy") : "unknown"}
        </p>
      </div>
    </div>
  );
}
