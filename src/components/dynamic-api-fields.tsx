"use client";

import { DynamicAllFieldsPanel } from "@/site";

interface DynamicApiFieldsProps {
  data: Record<string, unknown> | unknown[] | null | undefined;
  title?: string;
  usdToLydRate?: number;
  preferKeys?: string[];
  className?: string;
}

/** @deprecated Prefer DynamicAllFieldsPanel from `@/site` */
export function DynamicApiFields({
  data,
  title,
  usdToLydRate,
  preferKeys,
  className,
}: DynamicApiFieldsProps) {
  return (
    <DynamicAllFieldsPanel
      payload={data}
      title={title}
      usdToLydRate={usdToLydRate}
      preferKeys={preferKeys}
      className={className}
    />
  );
}
