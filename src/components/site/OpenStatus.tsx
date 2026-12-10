import { useEffect, useState } from "react";
import { BUSINESS } from "@/lib/business";

function nairobiHour(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour + minute / 60;
}

function clockLabel(hour: number) {
  const value = hour % 12 || 12;
  return `${value}:00 ${hour < 12 ? "AM" : "PM"}`;
}

export function getOpenStatus(now: Date = new Date()) {
  const hour = nairobiHour(now);
  const open = hour >= BUSINESS.openHour && hour < BUSINESS.closeHour;
  return {
    open,
    label: open
      ? `Open now · Closes ${clockLabel(BUSINESS.closeHour)}`
      : `Closed · Opens ${clockLabel(BUSINESS.openHour)}`,
  };
}

export function OpenStatus({ className = "" }: { className?: string }) {
  const [status, setStatus] = useState<ReturnType<typeof getOpenStatus>>(getOpenStatus);
  useEffect(() => {
    const tick = () => setStatus(getOpenStatus());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap ${className}`} aria-live="polite">
      <span className="relative flex h-2 w-2">
        {status.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-whatsapp opacity-60 motion-reduce:hidden" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${status.open ? "bg-whatsapp" : "bg-destructive"}`} />
      </span>
      <span className="hidden sm:inline">{status.label}</span>
      <span className="sm:hidden">{status.open ? `Open · Closes ${clockLabel(BUSINESS.closeHour)}` : `Closed · Opens ${clockLabel(BUSINESS.openHour)}`}</span>
    </span>
  );
}
