"use client";

import { Suspense, useCallback, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import type { DatesSetArg, EventClickArg } from "@fullcalendar/core";
import { useRouter } from "next/navigation";
import type { EventsApiResponse } from "@/types/event";

function CalendarInner() {
  const router = useRouter();
  const [calEvents, setCalEvents] = useState<
    { id: string; title: string; start: string; end?: string; allDay: boolean; color: string }[]
  >([]);

  const fetchEvents = useCallback(async (start: Date, end: Date) => {
    const params = new URLSearchParams({
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      limit: "500",
    });
    const res = await fetch(`/api/events?${params}`);
    if (!res.ok) return;
    const data: EventsApiResponse = await res.json();

    setCalEvents(
      data.events.map((e) => ({
        id: e.id,
        title: e.title,
        start: e.startTime,
        end: e.endTime ?? undefined,
        allDay: e.allDay,
        color: getSourceColor(e.source),
      }))
    );
  }, []);

  const handleDatesSet = useCallback(
    (arg: DatesSetArg) => {
      fetchEvents(arg.start, arg.end);
    },
    [fetchEvents]
  );

  const handleEventClick = useCallback(
    (arg: EventClickArg) => {
      router.push(`/events/${arg.event.id}`);
    },
    [router]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-foreground">Calendar</h1>
        <div className="mt-2 h-[2px] w-16 bg-gold" />
      </div>
      <div className="border-t-2 border-gold p-4">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,listWeek",
          }}
          events={calEvents}
          datesSet={handleDatesSet}
          eventClick={handleEventClick}
          height="auto"
          nowIndicator
          eventDisplay="block"
        />
      </div>
    </div>
  );
}

function getSourceColor(source: string): string {
  const colors: Record<string, string> = {
    localist: "#CEB888",
    boilerlink: "#B89D5C",
    datamine: "#9C8B4A",
    purdue_innovates: "#D4A843",
    cs_dept: "#8B7355",
    polytechnic: "#C4A352",
    ag_college: "#A89050",
    pharmacy: "#7A6B42",
  };
  return colors[source] ?? "#8B7355";
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center font-mono text-sm text-gold-dim">Loading calendar...</div>}>
      <CalendarInner />
    </Suspense>
  );
}
