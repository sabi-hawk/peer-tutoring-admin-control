"use client";

import ServiceTemplate from "./ServiceTemplate";
import { ServiceTemplateData } from "@/components/ServiceTemplate";

interface ItemTemplateProps {
  data: ServiceTemplateData;
  itemTitle: string;
}

export default function ItemTemplate({ data, itemTitle }: ItemTemplateProps) {
  return <ServiceTemplate data={data} serviceTitle={itemTitle} />;
}

export type { ServiceTemplateData as ItemTemplateData };

