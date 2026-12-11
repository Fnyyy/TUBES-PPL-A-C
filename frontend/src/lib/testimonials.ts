import type { Testimonial } from '@/lib/api';

export type TestimonialFormValues = {
  author_alias: string;
  content: string;
  publish_at: string;
  featured: boolean;
};

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function localDateTimeNow(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export function toLocalDateTimeInput(value?: string | null, fallbackDate?: string): string {
  const date = value ? new Date(value) : new Date(`${fallbackDate || todayISO()}T00:00:00`);
  if (Number.isNaN(date.getTime())) return localDateTimeNow();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function formatDateTimeID(value?: string | null, fallbackDate?: string): string {
  const date = value ? new Date(value) : new Date(`${fallbackDate || todayISO()}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'Jadwal tidak valid';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isFuturePublication(dateTime: string): boolean {
  const instant = new Date(dateTime).getTime();
  return Number.isFinite(instant) && instant > Date.now();
}

export function formValuesForTestimonial(item: Testimonial): TestimonialFormValues {
  return {
    author_alias: item.author_alias,
    content: item.content,
    publish_at: toLocalDateTimeInput(item.publish_at, item.published_at),
    featured: item.featured,
  };
}
