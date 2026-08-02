"use client";

import { ProductMark } from "@/components/brand/product-mark";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="grid min-h-screen place-items-center bg-muted/30 px-4">
          <section className="w-full max-w-md rounded-xl border bg-background p-6">
            <ProductMark />
            <h1 className="mt-6 text-2xl font-semibold tracking-normal">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              HansePort could not complete this action. Try again, or return to
              the workspace and continue from there.
            </p>
            <Button type="button" className="mt-6" onClick={reset}>
              Try again
            </Button>
          </section>
        </main>
      </body>
    </html>
  );
}
