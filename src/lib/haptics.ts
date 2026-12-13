/**
 * Small, best-effort haptic cues for touch devices.
 * Android browsers may support Vibration API; iOS Safari currently does not.
 * Never let unsupported haptics interrupt the shopping experience.
 */
export type HapticKind = "tap" | "success" | "warning";

const patterns: Record<HapticKind, number | number[]> = {
  tap: 8,
  success: [12, 28, 18],
  warning: [18, 36, 18],
};

export function triggerHaptic(kind: HapticKind = "tap") {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  try {
    if (window.matchMedia?.("(pointer: coarse)").matches !== true) return;
    if (window.localStorage.getItem("nth-haptics") === "off") return;
    if (typeof navigator.vibrate === "function") navigator.vibrate(patterns[kind]);
  } catch {
    // Haptics are optional; storage restrictions and unsupported devices are harmless.
  }
}

/** Allows a future in-app preference control to disable haptics without changing call sites. */
export function setHapticsEnabled(enabled: boolean) {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem("nth-haptics", enabled ? "on" : "off");
  } catch {
    // Ignore unavailable storage.
  }
}
