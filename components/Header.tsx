import Link from "next/link";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export default async function Header() {
  const session = await getSession(await headers()).catch(() => null);

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href={session ? "/dashboard" : "/"}
          className="text-lg font-bold tracking-tight text-gray-900 hover:text-blue-600 transition-colors"
        >
          NextNotes
        </Link>
        {session && <LogoutButton />}
      </div>
    </header>
  );
}
