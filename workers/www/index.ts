// www.tscmmh.bd → tscmmh.bd, keeping the path (Pages _redirects cannot match on host name).
export default {
  fetch(req: Request) {
    const u = new URL(req.url);
    u.protocol = "https:";
    u.hostname = "tscmmh.bd";
    return Response.redirect(u.toString(), 301);
  },
};
