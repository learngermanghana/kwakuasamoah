// Only the verified legacy web slug and the exact Consultation Booking product opt in.
export const CONSULTATION_PRODUCT_ID = "draft-41458823-d68a-4848-86eb-f387744ff4c2";
const CONSULTATION_WEB_ID = "service-study-abroad-guidance-4ff4c2";
export const GHANA_TIMEZONE = "Africa/Accra";
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isLiveConsultationService(value: unknown) {
  return value === CONSULTATION_PRODUCT_ID || value === CONSULTATION_PRODUCT_ID.slice(6) || value === CONSULTATION_WEB_ID;
}

export function validAppointmentDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function validAppointmentTime(value: unknown): value is string {
  return typeof value === "string" && TIME.test(value);
}

export function nextGhanaDate(now = Date.now()) {
  return new Date(now + 86_400_000).toISOString().slice(0, 10);
}

export function filterConflictedTime(times: string[], rejected?: string) {
  return [...new Set(times.filter(time => validAppointmentTime(time) && time !== rejected))];
}
