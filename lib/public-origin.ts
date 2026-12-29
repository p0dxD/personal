// Never derive public links from untrusted request headers.
export function publicOrigin() {
  const value = process.env.PODOI_ORIGIN;
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.origin === value) return url.origin;
  } catch { return; }
}
