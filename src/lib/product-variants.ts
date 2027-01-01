/** Return the colour options shown on the product page for the selected model. */
export function getAvailableProductColours(availableColours: unknown, modelColours: unknown, phoneModel: string): string[] {
  const perModel = modelColours && typeof modelColours === "object" && !Array.isArray(modelColours)
    ? modelColours as Record<string, unknown>
    : null;
  if (perModel && Object.keys(perModel).length > 0) {
    const selected = phoneModel ? perModel[phoneModel] : undefined;
    return Array.isArray(selected) ? selected.filter((colour): colour is string => typeof colour === "string") : [];
  }
  return Array.isArray(availableColours)
    ? availableColours.filter((colour): colour is string => typeof colour === "string")
    : [];
}
