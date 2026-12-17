// Personal 02: yagona ilova manzili (eski v1 URL'larga hech qachon bog'lanmaydi)
export const APP_URL = (
  process.env.APP_URL ||
  process.env.ILOVA_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  "https://personal-02.vercel.app"
).replace(/\/+$/, "");

export const APP_HOST = APP_URL.replace(/^https?:\/\//, "");
