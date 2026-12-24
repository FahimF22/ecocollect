import type { ReactNode } from "react";
import { PageHeader } from "@/components/site/page-header";

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

interface LegalPageProps {
  crumb: string;
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}

/** Shared layout for the Privacy Policy and Terms pages, with a table of contents. */
export function LegalPage({ crumb, title, intro, updated, sections }: LegalPageProps) {
  return (
    <>
      <PageHeader
        crumb={crumb}
        eyebrow={`Last updated ${updated}`}
        title={title}
        description={intro}
      />
      <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            On this page
          </p>
          <ol className="space-y-2 text-sm">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="max-w-3xl space-y-10">
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3">
              <h2 className="text-2xl font-bold">
                {index + 1}. {section.title}
              </h2>
              <div className="space-y-3 leading-relaxed text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1.5">
                {section.body}
              </div>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
