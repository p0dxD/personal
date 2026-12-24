import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { googleConfig } from "./google-config";

type Config = NonNullable<ReturnType<typeof googleConfig>>;
export const flowCookie = "__Host-podoi-google";
export const flowOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const random = () => randomBytes(32).toString("base64url");

export function begin(config: Config) {
  const state = random(),
    nonce = random(),
    verifier = random();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callback,
    response_type: "code",
    scope: "openid email",
    prompt: "select_account",
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  }).toString();
  return { url, flow: [state, nonce, verifier].join(".") };
}

export async function authorize(
  config: Config,
  query: URLSearchParams,
  flow: string,
) {
  if (!/^[\w-]{43}\.[\w-]{43}\.[\w-]{43}$/.test(flow)) return false;
  const [state, nonce, verifier] = flow.split(".");
  const code = query.get("code");
  if (!code || query.has("error") || query.get("state") !== state) return false;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: config.clientId,
      client_secret: config.secret,
      redirect_uri: config.callback,
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) return false;
  const { id_token } = await response.json();
  if (typeof id_token !== "string") return false;
  const { payload } = await jwtVerify(id_token, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "iat", "sub"],
  });
  if (
    payload.nonce !== nonce ||
    !payload.sub ||
    payload.email_verified !== true ||
    (payload.azp !== undefined && payload.azp !== config.clientId) ||
    typeof payload.email !== "string" ||
    payload.email.toLowerCase() !== config.email
  )
    return false;
  // For third-party email addresses the original verification may be stale.
  if (config.subject) return payload.sub === config.subject;
  return (
    config.email.endsWith("@gmail.com") ||
    (typeof payload.hd === "string" && !!payload.hd)
  );
}
