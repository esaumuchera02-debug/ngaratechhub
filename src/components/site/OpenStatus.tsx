import { useEffect, useState } from "react";
import { BUSINESS } from "@/lib/business";

export function getOpenStatus(now: Date = new Date()) {
  const eatHour = (now.getUTCHours() + 3 + now.getUTCMinutes() / 60) % 24;
  const open = eatHour >= BUSINESS.openHour && eatHour < BUSINESS.closeHour;
  return { open, label: open ? "Open now · Closes 7:00 PM" : "Closed · Opens 9:00 AM" };
}

export function OpenStatus({ className = "" }: { className?: string }) {
  const [status, setStatus] = useState<ReturnType<typeof getOpenStatus>>(getOpenStatus);
  useEffect(() => {
    const tick = () => setStatus(getOpenStatus());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap ${className}`} aria-live="polite">
      <span className="relative flex h-2 w-2">
        {status.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-whatsapp opacity-60 motion-reduce:hidden" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${status.open ? "bg-whatsapp" : "bg-destructive"}`} />
      </span>
      <span className="hidden sm:inline">{status.label}</span><span className="sm:hidden">{status.open ? "Open · Closes 7 PM" : "Closed · Opens 9 AM"}</span>
    </span>
  );
}
