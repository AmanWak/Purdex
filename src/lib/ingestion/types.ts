/** Result returned by every ingestor after a run */
export interface IngestResult {
  source: string;
  eventsFound: number;
  eventsCreated: number;
  eventsUpdated: number;
  errors: string[];
}

/** Every ingestor must implement this interface */
export interface EventIngestor {
  /** Unique source key (matches events.source column) */
  source: string;
  /** Human-readable name for logging */
  name: string;
  /** Fetch, transform, and upsert events. Returns a summary. */
  ingest(): Promise<IngestResult>;
}

/** Shape of a normalized event before DB insert */
export interface RawEvent {
  sourceId: string;
  source: string;
  title: string;
  description: string | null;
  descriptionHtml: string | null;
  startTime: Date;
  endTime: Date | null;
  allDay: boolean;
  locationName: string | null;
  room: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  experience: "inperson" | "virtual" | "hybrid" | null;
  url: string | null;
  imageUrl: string | null;
  isFree: boolean;
  ticketUrl: string | null;
  ticketCost: string | null;
  tags: string[];
  categories: { type: string; name: string; id?: string }[];
}
