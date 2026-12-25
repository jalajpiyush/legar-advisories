// Canonical host: www.legaladvisories.in -> legaladvisories.in (301, path kept).
// The _redirects domain rule alone did not fire for the attached www domain,
// so enforce it here. Everything else passes through untouched.
export async function onRequest(context: {
  request: Request;
  next: () => Promise<Response>;
}): Promise<Response> {
  const url = new URL(context.request.url);
  if (url.hostname === "www.legaladvisories.in") {
    url.hostname = "legaladvisories.in";
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
