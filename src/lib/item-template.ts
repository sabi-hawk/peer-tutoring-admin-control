// Re-export ServiceTemplateData as ItemTemplateData for compatibility
import { ServiceTemplateData } from "@/components/ServiceTemplate";
import { 
  parseServiceTemplateData, 
  getDefaultServiceTemplateForTitle 
} from "./service-template";

export type ItemTemplateData = ServiceTemplateData;

export function parseItemTemplateData(
  content: string
): ItemTemplateData | null {
  return parseServiceTemplateData(content);
}

export function getDefaultItemTemplateForTitle(
  title: string
): ItemTemplateData {
  return getDefaultServiceTemplateForTitle(title);
}

