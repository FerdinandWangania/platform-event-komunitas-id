/** Copy banner demo publik. Tampil di semua halaman saat APP_ENV=demo. */
export const DEMO_BANNER_TEXT = "Demo — tidak menerima uang sungguhan";

export function shouldShowDemoBanner(
  appEnv: string | undefined = process.env.APP_ENV,
): boolean {
  return appEnv?.trim() === "demo";
}
