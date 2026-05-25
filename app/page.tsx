import Link from "next/link";

export const metadata = { title: "NextNotes — Rich text notes, simply shared" };

export default function HomePage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 text-center">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">
        Notes that are easy to share
      </h1>
      <p className="text-lg text-gray-500 mb-10 max-w-md">
        Write rich-text notes with formatting, then share them publicly with a single link.
      </p>
      <div className="flex gap-3">
        <Link
          href="/login?mode=register"
          className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-6 py-2.5 transition-colors"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-gray-200 hover:border-gray-300 text-gray-700 text-sm font-medium px-6 py-2.5 transition-colors"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
