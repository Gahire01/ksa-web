export function formatDate(isoDate: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function readingTimeLabel(minutes: number) {
  return `${minutes} min read`;
}
