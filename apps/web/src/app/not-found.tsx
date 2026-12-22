import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-bold text-[#0F1B33]">Page not found</h1>
      <p className="mt-3 text-sm text-slate-600">
        The requested UGC Pathfinder page or Uni-Code could not be found.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-md bg-[#164293] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#103272]"
      >
        Return to Home
      </Link>
    </div>
  );
}
