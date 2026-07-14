import { Building2, ShieldCheck, Sparkles, Wrench } from "lucide-react";

const HIGHLIGHTS = [
  { icon: Building2, text: "One console for every property, unit and owner" },
  { icon: Wrench, text: "Caretaker assignments and complaints, always in sync" },
  { icon: Sparkles, text: "AI-assisted workflows rolling out through 2026" },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, white 0, transparent 45%), radial-gradient(circle at 80% 70%, white 0, transparent 40%)",
          }}
        />
        <div className="relative flex items-center gap-2 text-lg font-semibold">
          <div className="flex size-9 items-center justify-center rounded-lg bg-white/15">
            <Building2 className="size-5" />
          </div>
          Estateflow
        </div>

        <div className="relative space-y-6">
          <h1 className="text-3xl font-semibold leading-tight text-balance">
            A slimmer, modern way to run your UAE property portfolio.
          </h1>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-sm text-primary-foreground/90">
                <item.icon className="mt-0.5 size-4.5 shrink-0" />
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-primary-foreground/70">
          <ShieldCheck className="size-4" />
          Role-based access for Super Admins, Owners and Caretakers
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
