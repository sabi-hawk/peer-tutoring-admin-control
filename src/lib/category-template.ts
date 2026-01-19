// Re-export IndustryTemplateData as CategoryTemplateData for compatibility
import { IndustryTemplateData } from "@/components/IndustryTemplate";
import { 
  parseIndustryTemplateData, 
  getDefaultIndustryTemplateForTitle 
} from "./industry-template";

export type CategoryTemplateData = IndustryTemplateData;

export function parseCategoryTemplateData(
  content: string
): CategoryTemplateData | null {
  return parseIndustryTemplateData(content);
}

export function getDefaultCategoryTemplateForTitle(
  title: string
): CategoryTemplateData {
  return getDefaultIndustryTemplateForTitle(title);
}

