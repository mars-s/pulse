import { DashboardView } from "@/components/DashboardView";
import { PulseDot } from "@/components/PulseDot";
import { demoDays } from "@/lib/demoData";

export default function Demo() {
  const today = demoDays.at(-1)!;

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">Pulse</h1>
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <PulseDot color="var(--amber)" />
            {demoDays.length} days · demo fixture
          </div>
        </header>
        <DashboardView today={today} history={demoDays} />
      </div>
    </div>
  );
}
