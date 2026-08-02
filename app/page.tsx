import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, History, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto grid min-h-screen w-full max-w-6xl content-center gap-12 px-4 py-10 lg:grid-cols-[1fr_0.9fr] lg:px-6">
        <section className="flex flex-col justify-center">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold leading-none">HansePort</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Marine Invoice Control
              </p>
            </div>
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
            Maritime service invoices, controlled from Hamburg.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            HansePort Marine Services GmbH uses this workspace to submit port agency,
            vessel support, crew logistics, and marine supplier invoices through controlled
            approval and payment preparation.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Sign in to HansePort
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section
          aria-label="Invoice approval summary"
          className="grid content-center gap-3 rounded-xl border bg-card p-4 sm:p-5"
        >
          {[
            {
              icon: FileText,
              title: "Maritime invoice intake",
              text: "Capture service provider, vessel context, amount, due date, documents, and operational ownership.",
            },
            {
              icon: ShieldCheck,
              title: "Clear approval stages",
              text: "Route port-call and vessel-service invoices through manager, finance, and director approval.",
            },
            {
              icon: History,
              title: "Complete history",
              text: "Preserve reviewer decisions, invoice documents, and audit history for Hamburg-based operations.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.title} className="flex gap-3 rounded-lg border bg-background p-4">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">{item.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </div>
              </div>
            );
          })}
          <div className="mt-1 flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Private HansePort workspace access and role-based controls.
          </div>
        </section>
      </div>
    </main>
  );
}
