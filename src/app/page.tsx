import { auth, signIn } from "@/auth";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/SubmitButton";
import { PulseDot } from "@/components/PulseDot";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ reauth?: string }>;
}) {
  const session = await auth();
  const { reauth } = await searchParams;
  if (session && !session.error) redirect("/dashboard");

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="flex items-center gap-2.5">
          <PulseDot />
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">Pulse</h1>
        </div>
        <p className="max-w-sm text-[var(--muted)]">
          Your Fitbit Air data, distilled into daily readiness, recovery, and recommendations.
        </p>
        {reauth && (
          <p className="max-w-sm text-sm text-[var(--coral)]">
            Your Google session expired. Sign in again to keep syncing.
          </p>
        )}
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/dashboard" });
          }}
        >
          <SubmitButton>Sign in with Google</SubmitButton>
        </form>
      </div>
    </div>
  );
}
