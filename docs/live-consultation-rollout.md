# Live consultation booking rollout

This change is off by default. Only the verified Consultation Booking product and its existing public CTA/service aliases opt in. No store ID or credential is added. It uses the site's existing Sedifex store and server-side API key configuration.

Before enabling `SEDIFEX_LIVE_CONSULTATION_ENABLED=true` on this website:
1. Verify the configured workspace and exact service record. In **Items → Edit service**, make Consultation Booking require appointment date/time and publish it on Sedifex Book. Leave it as a direct appointment, not a scheduled event or quote.
2. Confirm the owner's intended working hours, duration and exceptions in **Bookings → Settings**. Enable **Apply availability to connected website bookings** and **Prevent overlapping online bookings for the same service**. The existing authenticated Sedifex POST owns validation and overlap protection.
3. Verify Sedifex checks the exact published slot product ID and the normalized legacy booking ID consistently for availability, service overrides and overlap handling (the product's stored ID starts with `draft-`). Do not enable while GET and POST disagree. In preview with mocks or separate test records, verify that a competing reservation disappears in the picker and only one checkout can claim the time.
4. Verify the hosted workspace's catalog lists the exact product as an appointment and reports strict enforcement. The website rechecks those public flags once at final live consultation submission, not on each date read, and blocks checkout if they are off or cannot be verified.
5. Validate the date picker and payment handoff in preview before enabling production. Production traffic is not needed for this verification.

The availability route reads only the selected service/date, does not poll, does not add another cache layer, and uses Ghana time (UTC). When the approved live picker is enabled, an empty response stays empty and an error does not fall back to invented times. A 409 prompts re-selection and suppresses the rejected time even if the refreshed upstream response is briefly cached. There is no automatic resubmission; keep the same request ID on uncertain retry of the same selection. Preferred-time flows for other services and scheduled event checkout remain unchanged.

Run `npm test` for the mocked booking and availability route checks. No live bookings, charges or settings changes are required.
