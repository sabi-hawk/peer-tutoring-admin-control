import { ISection } from "@/models/Section";
import HeroSection from "./HeroSection";
import ItemListSection from "./ItemListSection";
import StatsSection from "./StatsSection";
import CategoryListSection from "./CategoryListSection";
import AboutSection from "./AboutSection";
import HighlightsSection from "./HighlightsSection";
import CTASection from "./CTASection";
import FooterSection from "./FooterSection";
import FeaturesSection from "./FeaturesSection";
import CardsSection from "./CardsSection";
import PortfolioSection from "./PortfolioSection";
import ToolsSection from "./ToolsSection";
import BlogSection from "./BlogSection";
import ProcessSection from "./ProcessSection";
import FAQSection from "./FAQSection";
import LogosSection from "./LogosSection";

interface SectionRendererProps {
  section: ISection;
}

export default function SectionRenderer({ section }: SectionRendererProps) {
  switch (section.type) {
    case "hero":
      return <HeroSection section={section} />;
    case "item-list":
      return <ItemListSection section={section} />;
    case "stats":
      return <StatsSection section={section} />;
    case "category-list":
      return <CategoryListSection section={section} />;
    case "about":
      return <AboutSection section={section} />;
    case "highlights":
      return <HighlightsSection section={section} />;
    case "cta":
      return <CTASection section={section} />;
    case "footer":
      return <FooterSection section={section} />;
    case "features":
      return <FeaturesSection section={section} />;
    case "cards":
      return <CardsSection section={section} />;
    case "portfolio":
      return <PortfolioSection section={section} />;
    case "tools":
      return <ToolsSection section={section} />;
    case "blog":
      return <BlogSection section={section} />;
    case "process":
      return <ProcessSection section={section} />;
    case "faq":
      return <FAQSection section={section} />;
    case "logos":
      return <LogosSection section={section} />;
    default:
      return null;
  }
}
