'use client';

export default function BuyerError({ reset }: { reset: () => void }) {
  return <main className="mx-auto max-w-xl px-4 py-16 text-center" role="alert">
    <h1 className="text-2xl font-bold">Inventory is temporarily unavailable</h1>
    <p className="my-4">We couldn’t load the latest listings. Please try again shortly.</p>
    <button type="button" onClick={reset} className="rounded-lg bg-blue-700 px-5 py-3 text-white focus-visible:outline-2 focus-visible:outline-offset-2">Try again</button>
  </main>;
}
