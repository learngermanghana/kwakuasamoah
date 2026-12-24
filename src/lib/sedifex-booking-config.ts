import "server-only";

export type SedifexConfig = {
  baseUrl: string;
  apiKey?: string;
  storeId?: string;
  contractVersion: string;
  checkoutReturnUrl: string;
};

const FALLBACK_BASE_URL = "https://us-central1-sedifex-web.cloudfunctions.net";
const FALLBACK_RETURN_URL = "https://www.kwakulotteryy.com/payment/return";

export function getSedifexConfig(): SedifexConfig {
  const baseUrl =
    process.env.SEDIFEX_API_BASE_URL ||
    process.env.SEDIFEX_INTEGRATION_API_BASE_URL ||
    FALLBACK_BASE_URL;

  return {
    baseUrl,
    apiKey:
      process.env.SEDIFEX_INTEGRATION_API_KEY ||
      process.env.SEDIFEX_PRODUCTS_API_KEY ||
      process.env.SEDIFEX_BOOKING_API_KEY,
    storeId:
      process.env.SEDIFEX_BOOKING_TARGET_STORE_ID ||
      process.env.SEDIFEX_STORE_ID ||
      process.env.NEXT_PUBLIC_SEDIFEX_STORE_ID,
    contractVersion: process.env.SEDIFEX_CONTRACT_VERSION || "2026-04-13",
    checkoutReturnUrl: process.env.SEDIFEX_CHECKOUT_RETURN_URL || FALLBACK_RETURN_URL
  };
}

export const liveConsultationEnabled = () => process.env.SEDIFEX_LIVE_CONSULTATION_ENABLED === "true";
