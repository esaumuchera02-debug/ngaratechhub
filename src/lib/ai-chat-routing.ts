export function isExplicitHumanHandover(message: string): boolean {
  return /\b(?:talk|speak|connect|transfer|put me through)\s+(?:(?:me|to|with)\s+)*(?:(?:a|an|the)\s+)?(?:human|person|real person|agent|someone)\b|\b(?:i need|i want)\s+(?:(?:a|an|the)\s+)?(?:human|person|real person|agent)\b|\b(?:customer service|call me|human support|live support)\b/i.test(message);
}

/** Return only first-party Ngara order-tracking URLs; all other links belong to Lulu. */
export function getNgaraTrackingUrl(message: string): string | null {
  const candidates = message.match(/https?:\/\/[^\s<>()]+/gi) ?? [];
  for (const candidate of candidates) {
    const cleaned = candidate.replace(/[),.!?;:]+$/, "");
    try {
      const url = new URL(cleaned);
      const firstParty = url.hostname === "ngaratech.co.ke" || url.hostname === "www.ngaratech.co.ke";
      const trackingPath = /^\/track\/[^/]+\/?$/.test(url.pathname) || /^\/print\/track\/[^/]+\/?$/.test(url.pathname);
      if (firstParty && trackingPath) return cleaned;
    } catch {
      // Ignore malformed URLs and let the AI assistant handle the message.
    }
  }
  return null;
}
