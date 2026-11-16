import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

import { CONSENT_EVENT } from "@/lib/consent";
import { gtagEvent, loadGoogleAdsTag, loadGoogleAdsTagIfConsented } from "@/lib/analytics";

/**
 * Installs the Google Ads tag once the visitor accepts cookies and reports
 * client-side page changes to it. Renders nothing.
 */
export function GoogleAdsTag() {
  const path = useRouterState({ select: (s) => s.location.pathname + s.location.search });
  const firstRender = useRef(true);

  useEffect(() => {
    loadGoogleAdsTagIfConsented();
  }, []);

  useEffect(() => {
    const onConsent = (event: Event) => {
      if ((event as CustomEvent).detail === "accepted") loadGoogleAdsTag();
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  // gtag only sends a page view for the first load; report later navigations.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    gtagEvent("page_view", { page_path: path });
  }, [path]);

  return null;
}
