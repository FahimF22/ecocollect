import { AreasSection } from "@/components/home/areas-section";
import { AwarenessSection } from "@/components/home/awareness-section";
import { CategoriesSection } from "@/components/home/categories-section";
import { CtaSection } from "@/components/home/cta-section";
import { FaqSection } from "@/components/home/faq-section";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ImpactSection } from "@/components/home/impact-section";
import { WhyChooseUs } from "@/components/home/why-choose-us";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoriesSection />
      <HowItWorks />
      <WhyChooseUs />
      <ImpactSection />
      <AwarenessSection />
      <AreasSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}
