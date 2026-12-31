// Password hashing (bcrypt) in a Durable Object: it needs more CPU than a free-plan Pages Function gets per request.
// Not reachable from the internet (no route, no workers.dev); only TSC's Pages Functions call it through a binding.
// It stores and logs nothing.
import { DurableObject } from "cloudflare:workers";
import bcrypt from "bcryptjs";

export class PasswordHasher extends DurableObject {
  verify(password: string, hash: string) {
    return bcrypt.compareSync(password, hash);
  }
  hash(password: string) {
    return bcrypt.hashSync(password, 10);
  }
}

export default { fetch: () => new Response(null, { status: 404 }) };
