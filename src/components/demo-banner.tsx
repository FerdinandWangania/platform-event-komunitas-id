import { DEMO_BANNER_TEXT } from "@/lib/demo-banner";

export function DemoBanner() {
  return (
    <div
      role="status"
      className="border-b border-amber-800 bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-950"
    >
      {DEMO_BANNER_TEXT}
    </div>
  );
}
