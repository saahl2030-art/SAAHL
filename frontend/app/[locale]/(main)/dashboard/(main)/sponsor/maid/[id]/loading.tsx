import { Card, CardContent } from "@/components/ui/card";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b bg-background py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="h-8 w-24 bg-muted rounded animate-pulse" />
          <div className="flex gap-8">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-4 w-16 bg-muted rounded animate-pulse"
              />
            ))}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-3 gap-8">
        <div className="col-span-2 space-y-6">
          <Card>
            <div className="h-96 bg-muted rounded animate-pulse" />
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="h-8 w-48 bg-muted rounded animate-pulse mb-4" />
              <div className="h-4 w-full bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
        </div>
        <div className="col-span-1 space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 bg-muted rounded animate-pulse" />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
