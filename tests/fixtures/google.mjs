// Loaded only by the isolated Node test server. No calls to a real Google account.
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { createHash } from "node:crypto";
const { publicKey, privateKey } = await generateKeyPair("RS256");
const key = await exportJWK(publicKey);
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const address = typeof input === "string" ? input : (input.url ?? input.href);
  if (address === "https://www.googleapis.com/oauth2/v3/certs")
    return Response.json({ keys: [{ ...key, kid: "fixture" }] });
  if (address !== "https://oauth2.googleapis.com/token")
    return original(input, init);
  const form = new URLSearchParams(await new Request(input, init).text());
  const [kind, nonce, challenge] = form.get("code").split(".");
  if (
    createHash("sha256")
      .update(form.get("code_verifier"))
      .digest("base64url") !== challenge
  )
    return new Response(null, { status: 400 });
  const id_token = await new SignJWT({
    nonce: kind === "nonce" ? "other" : nonce,
    email: kind === "email" ? "other@example.com" : "owner@example.com",
    email_verified: kind !== "unverified",
    hd: "example.com",
  })
    .setProtectedHeader({ alg: "RS256", kid: "fixture" })
    .setSubject(kind === "subject" ? "other" : "owner")
    .setIssuedAt()
    .setExpirationTime(kind === "expired" ? 1 : "5m")
    .setAudience(kind === "aud" ? "other" : "sample")
    .setIssuer(
      kind === "issuer" ? "https://example.com" : "https://accounts.google.com",
    )
    .sign(privateKey);
  return Response.json({ id_token });
};
