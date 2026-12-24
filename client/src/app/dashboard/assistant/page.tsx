import { CircleHelp, Leaf, Recycle, Route, Tags, Truck } from "lucide-react";
import type { Metadata } from "next";
import { ChatPanel } from "@/components/assistant/chat-panel";
import { PageIntro } from "@/components/dashboard/page-intro";

export const metadata: Metadata = { title: "EcoBot assistant" };

const TOPICS = [
  { icon: Tags, text: "Which category your waste belongs to" },
  { icon: Recycle, text: "How plastic, paper, glass and metal are recycled" },
  { icon: Truck, text: "Requesting a pickup, step by step" },
  { icon: Route, text: "What happens after you submit a request" },
  { icon: Leaf, text: "Simple ways to reduce waste at home" },
];

export default function AssistantPage() {
  return (
    <>
      <PageIntro
        title="EcoBot assistant"
        description="Ask anything about sorting, recycling or using EcoCollect. Answers come from Google Gemini."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <ChatPanel
          autoFocus
          className="h-[min(720px,calc(100svh-13rem))] min-h-[28rem] overflow-hidden rounded-xl border lg:col-span-2"
        />
        <aside className="space-y-4">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="font-heading text-base font-semibold">EcoBot can help with</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {TOPICS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </span>
                  <span className="pt-1">{text}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="flex gap-3 rounded-xl border bg-card p-5 text-sm">
            <CircleHelp className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <p className="text-muted-foreground">
              EcoBot gives general guidance and can&apos;t see your account. For the status of a
              pickup or a payment, open <strong className="text-foreground">My requests</strong> or{" "}
              <strong className="text-foreground">Payments</strong>.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
