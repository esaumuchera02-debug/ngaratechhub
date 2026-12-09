export function productImageStoragePath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      const pathname = new URL(value).pathname;
      const marker = "/storage/v1/object/sign/product-images/";
      const index = pathname.indexOf(marker);
      return index >= 0 ? decodeURIComponent(pathname.slice(index + marker.length)) : null;
    } catch {
      return null;
    }
  }
  return value.startsWith("/") ? null : value;
}

export function productImageRequestUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const path = productImageStoragePath(value);
  return path ? `/api/public/product-image?path=${encodeURIComponent(path)}` : value;
}
