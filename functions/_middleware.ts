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
  const type = response.headers.get("content-type") || "";
  // A hashed asset from an older deploy no longer exists after a new
  // deploy, and Pages answers it with the SPA fallback HTML (200,
  // text/html, cacheable). Browsers refuse that as CSS/JS (nosniff) and
  // may cache the poisoned response, leaving the page unstyled. Answer
  // missing assets with a plain no-store 404 instead, on every host.
  if (url.pathname.startsWith("/assets/") && type.includes("text/html")) {
    return new Response("Not found", {
      status: 404,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }
  if (url.hostname !== "delalpha.com") return response;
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
