import { APP_NAME, HOME_HEADING, HOME_INTRO } from "@/lib/app-info";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-teal-800 uppercase">
        {APP_NAME}
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-stone-900">
        {HOME_HEADING}
      </h1>
      <p className="text-lg leading-8 text-stone-700">{HOME_INTRO}</p>
      <ul className="list-disc space-y-2 pl-5 text-stone-700">
        <li>Bahasa utama: Bahasa Indonesia</li>
        <li>Stack: Next.js App Router dan TypeScript</li>
        <li>Status: fondasi repository dan CI</li>
      </ul>
    </main>
  );
}
