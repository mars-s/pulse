import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SettingsClient } from "./SettingsClient";

export default async function Settings() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
        <header className="flex items-center gap-3">
          <Link href="/dashboard" className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">
            ← Back
          </Link>
        </header>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">Settings</h1>
        <SettingsClient userId={session.user.email} />
      </div>
    </div>
  );
}
