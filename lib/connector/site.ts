/** The app's public address. Behind the proxy, the request's own URL shows the container's address instead. */
export function siteAddress(headers: Headers): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return `${headers.get("x-forwarded-proto") ?? "http"}://${host}`;
}
