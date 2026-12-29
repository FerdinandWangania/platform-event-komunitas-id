import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { APP_NAME, HOME_HEADING, HOME_INTRO } from "@/lib/app-info";

describe("halaman awal", () => {
  it("merender copy berbahasa Indonesia dari komponen Home", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toContain(APP_NAME);
    expect(html).toContain(HOME_HEADING);
    expect(html).toContain(HOME_INTRO);
    expect(html).toContain("Bahasa utama: Bahasa Indonesia");
  });
});
