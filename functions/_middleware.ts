// Canonical hosts: www.legaladvisories.in -> legaladvisories.in and
// www.delalpha.com -> delalpha.com (301, path kept).
// Domain-based branding: the same website shows "Legal Advisories" on
// legaladvisories.in and "Del Alpha" (with the Δα logo) on delalpha.com.
// For Del Alpha HTML responses the name, domain, title/meta and favicon
// are swapped here on the server, so even the first paint and link
// previews carry the right brand. The contact email is left untouched.
export async function onRequest(context: {
  request: Request;
  next: () => Promise<Response>;
}): Promise<Response> {
  const url = new URL(context.request.url);
  if (url.hostname === "www.legaladvisories.in") {
    url.hostname = "legaladvisories.in";
    return Response.redirect(url.toString(), 301);
  }
  if (url.hostname === "www.delalpha.com") {
    url.hostname = "delalpha.com";
    return Response.redirect(url.toString(), 301);
  }
  const response = await context.next();
  if (url.hostname !== "delalpha.com") return response;
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return response;
  const html = await response.text();
  const branded = html
    .replaceAll("Legal Advisories", "Del Alpha")
    .replaceAll("https://legaladvisories.in/favicon.svg", "https://delalpha.com/delalpha-logo.svg?v=3")
    .replaceAll("/favicon.svg?v=original", "/delalpha-logo.svg?v=3")
    .replaceAll("legaladvisories.in", "delalpha.com");
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(branded, { status: response.status, headers });
}
