import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { DashboardClient } from "./DashboardClient";
import { PulseDot } from "@/components/PulseDot";

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  if (session.error) redirect("/?reauth=1");

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PulseDot />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">Pulse</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/settings" className="text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]">
              Settings
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button className="text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <DashboardClient userId={session.user.email} />
      </div>
    </div>
  );
}
