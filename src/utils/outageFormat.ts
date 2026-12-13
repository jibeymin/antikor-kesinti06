export function formatDateTR(value: string | null | undefined): string {
  if (!value) return "Belirtilmedi";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Geçersiz tarih";
  }

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(date);
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) {
    return "Belirtilmedi";
  }

  const totalMinutes = Math.round(minutes);

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (hours === 0) {
    return `${remainingMinutes} dakika`;
  }

  if (remainingMinutes === 0) {
    return `${hours} saat`;
  }

  return `${hours} saat ${remainingMinutes} dakika`;
}
