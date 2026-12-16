export async function authenticateCollectionReminderRequest(
  request: Request,
  expectedSecret: string | undefined,
): Promise<Response | null> {
  if (!expectedSecret) {
    return Response.json({ error: "Server configuration error" }, { status: 500 });
  }

  const match = /^Bearer ([^\\s,]+)$/i.exec(
    request.headers.get("authorization") ?? "",
  );
  const supplied = match?.[1];
  if (!supplied) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Compare fixed-length SHA-256 digests to avoid leaking token-prefix timing.
  const { createHash, timingSafeEqual } = await import("node:crypto");
  const digest = (value: string) =>
    createHash("sha256").update(value, "utf8").digest();
  const suppliedDigest = digest(supplied);
  const expectedDigest = digest(expectedSecret);

  return timingSafeEqual(suppliedDigest, expectedDigest)
    ? null
    : Response.json({ error: "Unauthorized" }, { status: 401 });
}
