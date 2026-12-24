import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";

/** Public website: navbar, page content, footer. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <AssistantLauncher />
    </>
  );
}
