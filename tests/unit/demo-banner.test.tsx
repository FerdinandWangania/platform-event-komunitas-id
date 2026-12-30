import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import RootLayout from "@/app/layout";
import { DemoBanner } from "@/components/demo-banner";
import { DEMO_BANNER_TEXT, shouldShowDemoBanner } from "@/lib/demo-banner";

const ORIGINAL_APP_ENV = process.env.APP_ENV;

afterEach(() => {
  if (ORIGINAL_APP_ENV === undefined) {
    delete process.env.APP_ENV;
  } else {
    process.env.APP_ENV = ORIGINAL_APP_ENV;
  }
});

describe("banner demo", () => {
  it("TC-006-13 menampilkan copy demo yang dapat dibaca pembaca layar", () => {
    const html = renderToStaticMarkup(<DemoBanner />);
    expect(html).toContain(DEMO_BANNER_TEXT);
    expect(html).toContain('role="status"');
    expect(html).toContain("tidak menerima uang sungguhan");
  });

  it("TC-006-13 banner tampil di layout saat APP_ENV=demo", () => {
    process.env.APP_ENV = "demo";
    expect(shouldShowDemoBanner()).toBe(true);
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>isi halaman</p>
      </RootLayout>,
    );
    expect(html).toContain(DEMO_BANNER_TEXT);
    expect(html).toContain("isi halaman");
  });

  it("TC-006-13 banner tidak tampil di lingkungan lokal", () => {
    process.env.APP_ENV = "local";
    expect(shouldShowDemoBanner()).toBe(false);
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>isi halaman</p>
      </RootLayout>,
    );
    expect(html).not.toContain(DEMO_BANNER_TEXT);
  });
});
