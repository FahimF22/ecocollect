import { Recycle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/** Temporary landing page — replaced by the full home page in the public-site phase. */
export default function Home() {
  return (
    <main className="container-page flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-highlight">
        <Recycle className="size-7" aria-hidden />
      </span>
      <Badge variant="secondary">Coming soon</Badge>
      <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">
        Smarter waste collection for cleaner neighbourhoods
      </h1>
      <p className="max-w-xl text-lg text-muted-foreground">
        EcoCollect lets households and businesses book a pickup, track it from request to
        recycling, and pay only for what was actually collected.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg">Request Waste Pickup</Button>
        <Button size="lg" variant="outline">
          Explore Services
        </Button>
      </div>
    </main>
  );
}
