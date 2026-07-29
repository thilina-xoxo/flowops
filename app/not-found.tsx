import Link from "next/link";

import { ProductMark } from "@/components/brand/product-mark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-muted/30 px-4">
      <section className="w-full max-w-md rounded-xl border bg-background p-6">
        <ProductMark />
        <h1 className="mt-6 text-2xl font-semibold tracking-normal">Page not found</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The workspace page you requested is unavailable or you may not have
          access to it.
        </p>
        <Link href="/dashboard" className={cn(buttonVariants(), "mt-6")}>
          Back to dashboard
        </Link>
      </section>
    </main>
  );
}
