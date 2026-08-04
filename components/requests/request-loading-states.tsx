import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-muted", className)} />;
}

function HeaderSkeleton({
  titleWidth = "w-56",
  action = false,
}: {
  titleWidth?: string;
  action?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="grid w-full gap-2">
        <SkeletonBlock className={cn("h-8", titleWidth)} />
        <SkeletonBlock className="h-4 w-full max-w-xl" />
      </div>
      {action ? <SkeletonBlock className="h-9 w-36" /> : null}
    </div>
  );
}

function FieldSkeleton() {
  return (
    <div className="grid gap-2">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="h-9 w-full" />
    </div>
  );
}

function FormSectionSkeleton({
  textarea = false,
  columns = "md:grid-cols-2",
}: {
  textarea?: boolean;
  columns?: string;
}) {
  return (
    <section className="grid gap-4">
      <div className="grid gap-2">
        <SkeletonBlock className="h-5 w-48" />
        <SkeletonBlock className="h-4 w-full max-w-md" />
      </div>
      <div className={cn("grid gap-4", columns)}>
        <FieldSkeleton />
        <FieldSkeleton />
        {textarea ? <SkeletonBlock className="h-28 md:col-span-2" /> : <FieldSkeleton />}
      </div>
    </section>
  );
}

function DetailCardSkeleton({ lines = 6 }: { lines?: number }) {
  return (
    <Card>
      <CardHeader className="gap-0 pb-4">
        <SkeletonBlock className="h-5 w-40" />
      </CardHeader>
      <CardContent className="grid gap-4">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className="grid gap-2">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className={cn("h-5", index % 3 === 0 ? "w-3/4" : "w-full")} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function RequestFormLoading() {
  return (
    <div className="grid gap-6">
      <HeaderSkeleton titleWidth="w-44" />
      <Card>
        <CardContent>
          <div className="grid gap-8 pt-6">
            <FormSectionSkeleton textarea columns="md:grid-cols-2" />
            <FormSectionSkeleton columns="md:grid-cols-3" />
            <FormSectionSkeleton columns="md:grid-cols-2" />
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <SkeletonBlock className="h-9 w-full sm:w-28" />
              <SkeletonBlock className="h-9 w-full sm:w-40" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function RequestDetailLoading() {
  return (
    <div className="grid gap-6">
      <HeaderSkeleton titleWidth="w-72" action />
      <SkeletonBlock className="h-4 w-32" />
      <section className="grid gap-4 rounded-lg border bg-card p-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="grid gap-2">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-5 w-32" />
          </div>
        ))}
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="grid gap-6">
          <DetailCardSkeleton lines={7} />
          <DetailCardSkeleton lines={4} />
          <DetailCardSkeleton lines={5} />
        </div>
        <div className="grid content-start gap-6">
          <DetailCardSkeleton lines={3} />
          <DetailCardSkeleton lines={4} />
        </div>
      </div>
    </div>
  );
}

export function RequestsListLoading() {
  return (
    <div className="grid gap-6">
      <HeaderSkeleton action />
      <Card>
        <CardHeader>
          <SkeletonBlock className="h-5 w-32" />
        </CardHeader>
        <CardContent className="grid gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-14" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
