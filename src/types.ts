export interface Volume {
  id: number;
  number: number;
  title: string;
}

export interface Act {
  id: number;
  slug: string;
  title: string;
  year: number | null;
  language: string | null;
  status?: string;
  date_of_publication?: string;
}

export interface PaginatedActs {
  acts: Act[];
  total: number;
}

export interface Section {
  id: number;
  section_number: string | null;
  heading: string | null;
  body: string;
  ordinal: number;
}

export interface ActDetail {
  id: number;
  slug: string;
  title: string;
  year: number | null;
  language: string | null;
  status?: string;
  date_of_publication?: string;
  act_number?: string;
  volume_id?: number;
  volume_title?: string;
  source_url: string | null;
  raw_text: string | null;
  sections: Section[];
}

export interface SearchResult {
  act_id: number;
  act_title: string;
  section_id: number | null;
  section_heading: string | null;
  snippet: string;
}

export interface UpdateStatus {
  status: "checking" | "downloading" | "parsing" | "up_to_date" | "updated" | "error";
  message: string;
}

export interface Source {
  act_title: string;
  section_heading: string | null;
  snippet: string;
  act_id: number;
}

export interface AiMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  isStreaming?: boolean;
}

export type HomeTab = "chronological" | "volume" | "year";

export interface ActContext {
  volumeTitle?: string;
  year?: number;
}
