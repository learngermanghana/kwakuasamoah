"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { cleanBookingContact, validateBookingContact } from "@/lib/booking-validation";
import { filterConflictedTime, GHANA_TIMEZONE, isLiveConsultationService, consultationDateBounds, dateInConsultationWindow, rememberConflictedTime } from "@/lib/live-consultation";

type ServiceOption = {
  id: string;
  name: string;
  priceLabel?: string;
  price?: number;
  currency?: "GHS" | "USD";
  priceGhs?: number;
  priceUsd?: number;
  exchangeRateUpdatedAt?: string;
  category?: string;
};

type BookingFormProps = {
  serviceOptions: ServiceOption[];
  liveConsultationEnabled?: boolean;
};

type PaymentMethod = "paystack";

type FormState = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  bookingDate: string;
  bookingTime: string;
  notes: string;
  website: string;
  consent: boolean;
  agreement: boolean;
  paymentMethod: PaymentMethod;
};

type BookingApiResponse = {
  ok?: boolean;
  error?: string;
  message?: string;
  bookingId?: string;
  reference?: string;
  sedifexOrderId?: string;
  orderId?: string;
  clientOrderId?: string;
  requestId?: string;
  checkoutUrl?: string;
  authorizationUrl?: string;
  fieldErrors?: Partial<Record<"customerName" | "customerEmail" | "customerPhone", string>>;
  checkout?: {
    checkoutUrl?: string;
    authorizationUrl?: string;
    authorization_url?: string;
  };
};

type ValidationErrors = Partial<Record<keyof FormState, string>>;

const TIME_OPTIONS = Array.from({ length: 24 * 2 }, (_, index) => {
  const hours = Math.floor(index / 2);
  const minutes = index % 2 === 0 ? "00" : "30";
  const label = `${String(hours).padStart(2, "0")}:${minutes}`;
  return { value: label, label };
});

function getSelectedService(serviceOptions: ServiceOption[], serviceId: string) {
  return serviceOptions.find((option) => option.id === serviceId);
}

function getInitialService(
  serviceOptions: ServiceOption[],
  prefilledServiceId?: string,
  prefilledServiceName?: string
) {
  return (
    serviceOptions.find((service) => service.id === prefilledServiceId) ||
    serviceOptions.find((service) => service.name === prefilledServiceName) ||
    null
  );
}

function getCheckoutUrl(data: BookingApiResponse | null) {
  return (
    data?.checkoutUrl ||
    data?.authorizationUrl ||
    data?.checkout?.checkoutUrl ||
    data?.checkout?.authorizationUrl ||
    data?.checkout?.authorization_url ||
    ""
  );
}

export function BookingForm({ serviceOptions, liveConsultationEnabled = false }: BookingFormProps) {
  // Keep query-string service selection on the client so /book can be cached by the CDN.
  const searchParams = useSearchParams();
  const requestAttempt = useRef<{ signature: string; key: string } | null>(null);
  const submittingRef = useRef(false);
  const prefilledServiceId = searchParams.get("serviceId") ?? undefined;
  const prefilledServiceName = searchParams.get("serviceName") ?? undefined;
  const preselectedService = getInitialService(serviceOptions, prefilledServiceId, prefilledServiceName);

  const [formState, setFormState] = useState<FormState>({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    serviceId: preselectedService?.id || "",
    serviceName: preselectedService?.name || prefilledServiceName || "",
    bookingDate: "",
    bookingTime: "",
    notes: "",
    website: "",
    consent: false,
    agreement: false,
    paymentMethod: "paystack"
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const [availability, setAvailability] = useState<{ key: string; times: string[]; error?: string } | null>(null);
  const [availabilityVersion, refreshAvailability] = useState(0);
  const rejected = useRef(new Map<string, Set<string>>());
  const liveAppointment = liveConsultationEnabled && isLiveConsultationService(formState.serviceId);
  const selectedDate = formState.bookingDate;
  const selectedId = formState.serviceId;
  const dateBounds = consultationDateBounds();
  const dateAndServiceKey = liveAppointment && dateInConsultationWindow(selectedDate, dateBounds)
    ? JSON.stringify([selectedId, selectedDate]) : "";
  const availabilityKey = dateAndServiceKey ? JSON.stringify([dateAndServiceKey, availabilityVersion]) : "";
  const timeOptions = availabilityKey && availability?.key === availabilityKey ? availability.times : [];
  const loadingTimes = Boolean(availabilityKey && availability?.key !== availabilityKey);
  const availabilityError = availability?.key === availabilityKey ? availability.error : undefined;

  useEffect(() => {
    if (!availabilityKey) return;
    const controller = new AbortController();
    const url = "/api/appointment-times?" + new URLSearchParams({ serviceId: selectedId, date: selectedDate }).toString();
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load appointment times.");
        const data = await response.json();
        if (data?.serviceId !== selectedId || data.date !== selectedDate || data.timezone !== GHANA_TIMEZONE || !Array.isArray(data.times)) {
          throw new Error("Unable to load appointment times.");
        }
        const excluded = rejected.current.get(dateAndServiceKey);
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey, times: filterConflictedTime(data.times, excluded) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey, times: [], error: "Could not load available times. Try again." });
      });
    return () => controller.abort();
  }, [availabilityKey, dateAndServiceKey, selectedDate, selectedId]);

  // A client-side transition from one service to another should update the selection.
  // Don't reset form fields when the visitor simply edits their booking details.
  useEffect(() => {
    if (!prefilledServiceId && !prefilledServiceName) return;
    const service = getInitialService(serviceOptions, prefilledServiceId, prefilledServiceName);
    if (!service) return;
    setFormState((current) =>
      current.serviceId === service.id
        ? current
        : { ...current, serviceId: service.id, serviceName: service.name, bookingTime: "" }
    );
  }, [prefilledServiceId, prefilledServiceName, serviceOptions]);

  const selectedService = getSelectedService(serviceOptions, formState.serviceId);
  const selectedPriceLabel = useMemo(() => {
    if (!selectedService) return "Price will be confirmed before checkout";

    if (typeof selectedService.priceGhs === "number" && typeof selectedService.priceUsd === "number") {
      const ghs = selectedService.priceGhs.toLocaleString("en", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      const usd = selectedService.priceUsd.toLocaleString("en", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      return `GHS ${ghs} · USD ${usd}`;
    }

    if (typeof selectedService.price === "number") {
      return `${selectedService.currency || "GHS"} ${selectedService.price.toLocaleString("en", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    }

    return selectedService.priceLabel || "Price will be confirmed before checkout";
  }, [selectedService]);

  const legacyMinimumDate = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().split("T")[0];
  }, []);

  const minimumDate = liveAppointment ? dateBounds.min : legacyMinimumDate;

  function validate(nextState: FormState) {
    const nextErrors: ValidationErrors = {};
    const contactErrors = validateBookingContact(nextState);

    if (contactErrors.customerName) nextErrors.customerName = contactErrors.customerName;
    if (contactErrors.customerEmail) nextErrors.customerEmail = contactErrors.customerEmail;
    if (contactErrors.customerPhone) nextErrors.customerPhone = contactErrors.customerPhone;
    if (!nextState.serviceId) nextErrors.serviceId = "Please choose a service.";
    if (!nextState.bookingDate) nextErrors.bookingDate = "Please choose your preferred date.";
    else if (nextState.bookingDate < minimumDate) nextErrors.bookingDate = "Please choose a future date.";
    else if (liveAppointment && !dateInConsultationWindow(nextState.bookingDate, dateBounds)) nextErrors.bookingDate = "Please choose a valid date within the next 90 days.";
    if (liveAppointment && (!nextState.bookingTime || !timeOptions.includes(nextState.bookingTime))) nextErrors.bookingTime = "Choose an available Ghana-time appointment.";
    else if (!nextState.bookingTime) nextErrors.bookingTime = "Please choose your preferred time.";
    if (nextState.notes.length > 1000) nextErrors.notes = "Notes can be up to 1000 characters.";
    if (!nextState.consent) nextErrors.consent = "Please confirm consent so we can follow up.";
    if (!nextState.agreement) nextErrors.agreement = "Please accept the booking terms to continue.";
    return nextErrors;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setResultMessage(null);

    const nextErrors = validate(formState);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const contact = cleanBookingContact(formState);
    const payload = {
      customerName: contact.customerName,
      customerEmail: contact.customerEmail,
      customerPhone: contact.customerPhone,
      serviceId: formState.serviceId,
      serviceName: selectedService?.name || formState.serviceName,
      bookingDate: formState.bookingDate,
      bookingTime: formState.bookingTime,
      notes: formState.notes,
      quantity: 1,
      paymentMethod: formState.paymentMethod,
      website: formState.website,
      attributes: {
        source: "website_booking_form",
        sourceChannel: "client_website",
        sourceLabel: "Client website",
        pageUrl: window.location.href,
        timezone: liveAppointment ? GHANA_TIMEZONE : Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: navigator.language
      }
    };

    const signature = JSON.stringify(payload);
    if (requestAttempt.current?.signature !== signature) {
      requestAttempt.current = { signature, key: crypto.randomUUID() };
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/integration-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey: requestAttempt.current.key })
      });
      const data = (await response.json().catch(() => null)) as BookingApiResponse | null;

      if (liveAppointment && response.status === 409 && data?.error === "appointment-unavailable") {
        rememberConflictedTime(rejected.current, dateAndServiceKey, formState.bookingTime);
        setFormState(previous => previous.serviceId === selectedId && previous.bookingDate === selectedDate
          ? { ...previous, bookingTime: "" } : previous);
        refreshAvailability(version => version + 1);
        setResultMessage({ kind: "error", text: "That time is no longer available. Choose another time." });
        return;
      }

      if (!response.ok || !data?.ok) {
        if (data?.fieldErrors) setErrors((previous) => ({ ...previous, ...data.fieldErrors }));
        const fallbackMessage = "We could not submit your booking right now. Please try again in a few minutes.";
        const serverMessage = data?.message || data?.error || fallbackMessage;
        const errorDetails = [data?.error ? `Code: ${data.error}` : "", data?.requestId ? `Request ID: ${data.requestId}` : ""]
          .filter(Boolean)
          .join(" · ");

        setResultMessage({
          kind: "error",
          text: errorDetails ? `${serverMessage} (${errorDetails})` : serverMessage
        });
        return;
      }

      const checkoutUrl = getCheckoutUrl(data);
      if (checkoutUrl) {
        window.location.assign(checkoutUrl);
        return;
      }

      setResultMessage({
        kind: "success",
        text: data?.message || "Booking request saved. We will contact you shortly."
      });
      setFormState((previous) => ({
        ...previous,
        customerName: "",
        customerEmail: "",
        customerPhone: "",
        bookingDate: "",
        bookingTime: "",
        notes: "",
        website: "",
        consent: false,
        agreement: false
      }));
      setErrors({});
    } catch {
      setResultMessage({ kind: "error", text: "Network error. Please check your connection and try again." });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-3xl border border-[#d8d6cf] bg-white p-6 shadow-sm" noValidate>
      <div className="grid gap-4 rounded-2xl border border-[#d8d6cf] bg-[#fffdf8] p-4 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected service price</p>
          <p className="mt-1 text-lg font-semibold text-[#0b2d4f]">
            {selectedPriceLabel}
          </p>
          {selectedService?.exchangeRateUpdatedAt && typeof selectedService.priceGhs === "number" && typeof selectedService.priceUsd === "number" ? (
            <p className="mt-1 text-xs text-slate-500">Currency conversion supplied by Sedifex.</p>
          ) : null}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment method</p>
          <p className="mt-1 text-lg font-semibold text-[#0b2d4f]">Paystack</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="customerName" className="block text-sm font-medium text-zinc-900">Full name *</label>
          <input
            id="customerName"
            name="customerName"
            value={formState.customerName}
            onChange={(event) => setFormState((previous) => ({ ...previous, customerName: event.target.value }))}
            className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
            autoComplete="name"
            required
            maxLength={80}
            aria-invalid={Boolean(errors.customerName)}
            aria-describedby={errors.customerName ? "customerName-error" : "customerName-help"}
          />
          <p id="customerName-help" className="text-xs text-slate-500">Enter your first and last name as they should appear on the booking.</p>
          {errors.customerName ? <p id="customerName-error" className="text-sm text-red-700">{errors.customerName}</p> : null}
        </div>
        <div className="space-y-1">
          <label htmlFor="customerPhone" className="block text-sm font-medium text-zinc-900">Phone / WhatsApp *</label>
          <input
            id="customerPhone"
            name="customerPhone"
            value={formState.customerPhone}
            onChange={(event) => setFormState((previous) => ({ ...previous, customerPhone: event.target.value }))}
            className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
            autoComplete="tel"
            inputMode="tel"
            required
            maxLength={24}
            aria-invalid={Boolean(errors.customerPhone)}
            aria-describedby={errors.customerPhone ? "customerPhone-error" : "customerPhone-help"}
          />
          <p id="customerPhone-help" className="text-xs text-slate-500">Include the country code if this is an international number.</p>
          {errors.customerPhone ? <p id="customerPhone-error" className="text-sm text-red-700">{errors.customerPhone}</p> : null}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="customerEmail" className="block text-sm font-medium text-zinc-900">Email address *</label>
        <input
          id="customerEmail"
          name="customerEmail"
          type="email"
          value={formState.customerEmail}
          onChange={(event) => setFormState((previous) => ({ ...previous, customerEmail: event.target.value }))}
          className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          aria-invalid={Boolean(errors.customerEmail)}
          aria-describedby={errors.customerEmail ? "customerEmail-error" : undefined}
        />
        {errors.customerEmail ? <p id="customerEmail-error" className="text-sm text-red-700">{errors.customerEmail}</p> : null}
      </div>

      <div className="space-y-1">
        <label htmlFor="serviceId" className="block text-sm font-medium text-zinc-900">Service *</label>
        <select
          id="serviceId"
          name="serviceId"
          value={formState.serviceId}
          onChange={(event) => {
            const selected = getSelectedService(serviceOptions, event.target.value);
            setFormState((previous) => ({
              ...previous,
              serviceId: event.target.value,
              serviceName: selected?.name || "",
              bookingTime: liveConsultationEnabled && (isLiveConsultationService(previous.serviceId) || isLiveConsultationService(event.target.value)) ? "" : previous.bookingTime
            }));
          }}
          className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
        >
          <option value="">Select a service</option>
          {serviceOptions.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}{service.priceLabel ? ` — ${service.priceLabel}` : ""}
            </option>
          ))}
        </select>
        {errors.serviceId ? <p className="text-sm text-red-700">{errors.serviceId}</p> : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="bookingDate" className="block text-sm font-medium text-zinc-900">{liveAppointment ? "Appointment date *" : "Preferred date *"}</label>
          <input
            id="bookingDate"
            name="bookingDate"
            type="date"
            min={minimumDate}
            max={liveAppointment ? dateBounds.max : undefined}
            value={formState.bookingDate}
            onChange={(event) => setFormState((previous) => ({ ...previous, bookingDate: event.target.value, bookingTime: liveAppointment ? "" : previous.bookingTime }))}
            className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
          />
          {errors.bookingDate ? <p className="text-sm text-red-700">{errors.bookingDate}</p> : null}
        </div>
        <div className="space-y-1">
          <label htmlFor="bookingTime" className="block text-sm font-medium text-zinc-900">{liveAppointment ? "Available time (Ghana time, UTC) *" : "Preferred time *"}</label>
          <select
            id="bookingTime"
            name="bookingTime"
            disabled={liveAppointment && (!timeOptions.length || loadingTimes)}
            value={formState.bookingTime}
            onChange={(event) => setFormState((previous) => ({ ...previous, bookingTime: event.target.value }))}
            className="w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
          >
            <option value="">Select time</option>
            {(liveAppointment ? timeOptions.map(value => ({ value, label: value })) : TIME_OPTIONS).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          {liveAppointment && !formState.bookingDate ? <p className="text-xs text-slate-500">Choose a date to check times.</p> : null}
          {liveAppointment && loadingTimes ? <p role="status" className="text-xs text-slate-500">Checking available times…</p> : null}
          {liveAppointment && availabilityError ? <p role="status" className="text-sm text-red-700">{availabilityError} <button type="button" className="underline" onClick={() => refreshAvailability(version => version + 1)}>Try again</button></p> : null}
          {liveAppointment && availabilityKey && !loadingTimes && !availabilityError && !timeOptions.length ? <p role="status" className="text-sm text-slate-600">No available times on this date. Choose another date.</p> : null}
          {errors.bookingTime ? <p className="text-sm text-red-700">{errors.bookingTime}</p> : null}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="notes" className="block text-sm font-medium text-zinc-900">What do you need help with?</label>
        <textarea
          id="notes"
          name="notes"
          value={formState.notes}
          onChange={(event) => setFormState((previous) => ({ ...previous, notes: event.target.value }))}
          className="min-h-36 w-full rounded-xl border border-[#d8d6cf] px-4 py-3 outline-none transition focus:border-[#0d6f73] focus:ring-2 focus:ring-[#0d6f73]/20"
          maxLength={1000}
        />
        {errors.notes ? <p className="text-sm text-red-700">{errors.notes}</p> : null}
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          value={formState.website}
          onChange={(event) => setFormState((previous) => ({ ...previous, website: event.target.value }))}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-zinc-700" htmlFor="consent">
        <input
          id="consent"
          name="consent"
          type="checkbox"
          checked={formState.consent}
          onChange={(event) => setFormState((previous) => ({ ...previous, consent: event.target.checked }))}
          className="mt-1"
        />
        <span>I consent to being contacted about this booking request.</span>
      </label>
      {errors.consent ? <p className="text-sm text-red-700">{errors.consent}</p> : null}

      <label className="flex items-start gap-2 text-sm text-zinc-700" htmlFor="agreement">
        <input
          id="agreement"
          name="agreement"
          type="checkbox"
          checked={formState.agreement}
          onChange={(event) => setFormState((previous) => ({ ...previous, agreement: event.target.checked }))}
          className="mt-1"
        />
        <span>I understand this creates a booking request for team review and confirmation.</span>
      </label>
      {errors.agreement ? <p className="text-sm text-red-700">{errors.agreement}</p> : null}

      {resultMessage ? (
        <p className={resultMessage.kind === "success" ? "rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" : "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"}>
          {resultMessage.text}
        </p>
      ) : null}

      <button
        type="submit"
        className="rounded-2xl bg-[#0d6f73] px-6 py-3 font-semibold text-white transition hover:bg-[#0a5b5f] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting || (liveAppointment && (!formState.bookingTime || !timeOptions.includes(formState.bookingTime)))}
      >
        {isSubmitting ? "Saving booking..." : "Submit booking request"}
      </button>
    </form>
  );
}
