"use client";

import { useEffect, useState } from "react";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";

export function AnnouncementBar() {
  const messages = [
    ...storeConfig.announcementMessages,
    `Complimentary shipping on orders above ${formatINR(storeConfig.shipping.freeThreshold)}`,
  ];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  return (
    <div className="bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-2 px-3 sm:px-4 text-center">
      <p className="leading-snug font-medium">{messages[index]}</p>
    </div>
  );
}
