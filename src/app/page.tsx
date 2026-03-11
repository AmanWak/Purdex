import { EventList } from "@/components/event-list";

export default function Home() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-foreground">
          Purdue Events
        </h1>
        <div className="mt-2 h-[2px] w-16 bg-gold" />
        <p className="mt-3 font-mono text-sm text-gold-dim">
          1,705 events across 6 sources{" "}
          <span className="text-muted-foreground">//</span> updated weekly
        </p>
      </div>
      <EventList />
    </div>
  );
}
