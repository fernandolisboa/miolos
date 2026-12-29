"use client";

import { useDayTruth } from "@miolos/play/day/day-truth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function HubNewDay({ date }: { readonly date: string }) {
  const router = useRouter();
  const served = useDayTruth()?.date;
  const later = served !== undefined && served > date ? served : undefined;

  useEffect(() => {
    if (later !== undefined) {
      router.refresh();
    }
  }, [later, router]);

  return null;
}
