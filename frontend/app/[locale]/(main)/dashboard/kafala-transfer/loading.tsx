import { Skeleton } from "@/components/ui/skeleton";

export default function KafalaTransferLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar Skeleton */}
      <div className="fixed top-0 left-0 right-0 h-20 bg-card border-b border-border z-40">
        <div className="container mx-auto px-4 h-full flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-24" />
        </div>
      </div>

      <main className="pt-24">
        {/* Header Section Skeleton */}
        <section className="py-12 border-b border-border bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <Skeleton className="h-8 w-48 mb-2" />
                <Skeleton className="h-4 w-64" />
              </div>
              <Skeleton className="h-12 w-32" />
            </div>
          </div>
        </section>

        {/* Cards Section Skeleton */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <Skeleton className="h-10 w-48 mb-8" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-96 rounded-lg" />
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
