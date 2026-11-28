export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

export interface DayEntry {
  day: number;
  title: string;
  message: string;
  media: MediaItem[];
}

export interface CalendarConfig {
  recipientName: string;
  year: number;
  subtitle: string;
  unlockHour: number;
  timezone: string;
  days: DayEntry[];
}
