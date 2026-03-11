/** Shared event type used across frontend and API responses */
export interface Event {
  id: string;
  sourceId: string;
  source: string;
  title: string;
  description: string | null;
  descriptionHtml: string | null;
  startTime: string;
  endTime: string | null;
  allDay: boolean;
  locationName: string | null;
  room: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  experience: string | null;
  url: string | null;
  imageUrl: string | null;
  isFree: boolean;
  ticketUrl: string | null;
  ticketCost: string | null;
  tags: string[];
  categories: EventCategory[];
}

export interface EventCategory {
  type: string;
  name: string;
}

export interface EventsApiResponse {
  events: Event[];
  total: number;
  page: number;
  totalPages: number;
}
