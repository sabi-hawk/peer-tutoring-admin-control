"use client";

import IndustryTemplate from "./IndustryTemplate";
import { IndustryTemplateData } from "@/lib/industry-template";

interface CategoryTemplateProps {
  data: IndustryTemplateData;
  categoryTitle: string;
}

export default function CategoryTemplate({ data, categoryTitle }: CategoryTemplateProps) {
  return <IndustryTemplate data={data} industryTitle={categoryTitle} />;
}

export type { IndustryTemplateData as CategoryTemplateData };

