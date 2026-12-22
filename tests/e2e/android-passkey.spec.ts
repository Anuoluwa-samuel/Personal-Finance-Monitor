import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { request as playwrightRequest } from "@playwright/test";
import { ANDROID_CERT_SHA256, BASE_URL, PASSWORD } from "./env";
import { apiSession, expect, randomIp, test } from "./helpers";

const newClient = () => playwrightRequest.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest();
const b64 = (data: Buffer | string) => Buffer.from(data).toString("base64url");
const ORIGIN = `android:apk-key-hash:${b64(Buffer.from(ANDROID_CERT_SHA256.replaceAll(":", ""), "hex"))}`;

/** Just enough CBOR to write what an authenticator returns. */
function cbor(value: unknown): Buffer {
  const head = (major: number, n: number) => (n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]));
  if (typeof value === "number") return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (typeof value === "string") return Buffer.concat([head(3, Buffer.byteLength(value)), Buffer.from(value)]);
  if (Buffer.isBuffer(value)) return Buffer.concat([head(2, value.length), value]);
  const entries = [...(value as Map<unknown, unknown>)];
  return Buffer.concat([head(5, entries.length), ...entries.flatMap(([k, v]) => [cbor(k), cbor(v)])]);
}

/** A software stand-in for the phone's passkey store. */
function authenticator() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const id = randomBytes(32);
  const jwk = publicKey.export({ format: "jwk" });
  const cose = cbor(new Map<number, number | Buffer>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x!, "base64url")], [-3, Buffer.from(jwk.y!, "base64url")]]));
  const rpIdHash = sha256("localhost");
  let counter = 0;
  const clientData = (type: string, challenge: string, origin: string) => Buffer.from(JSON.stringify({ type, challenge, origin }));
  const authData = (flags: number, extra: Buffer[] = []) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(++counter);
    return Buffer.concat([rpIdHash, Buffer.from([flags]), count, ...extra]);
  };
  return {
    create(challenge: string, origin = ORIGIN) {
      const length = Buffer.from([0, id.length]);
      const data = authData(0x45, [Buffer.alloc(16), length, id, cose]); // present, verified, has a credential
      return {
        id: b64(id), rawId: b64(id), type: "public-key", clientExtensionResults: {},
        response: { clientDataJSON: b64(clientData("webauthn.create", challenge, origin)), attestationObject: b64(cbor(new Map<string, unknown>([["fmt", "none"], ["attStmt", new Map()], ["authData", data]]))), transports: ["internal"] },
      };
    },
    get(challenge: string, userHandle: string, origin = ORIGIN) {
      const data = authData(0x05);
      const client = clientData("webauthn.get", challenge, origin);
      return {
        id: b64(id), rawId: b64(id), type: "public-key", clientExtensionResults: {},
        response: { clientDataJSON: b64(client), authenticatorData: b64(data), signature: b64(sign("sha256", Buffer.concat([data, sha256(client)]), privateKey)), userHandle },
      };
    },
  };
}

test("the Android app can add a passkey and sign in with it; another app's signature is refused", async ({ request }) => {
  const email = await apiSession(request, "phone-passkey");
  const login = await (await newClient()).post("/api/auth/sign-in/email", { data: { email, password: PASSWORD } });
  const bearer = { authorization: `Bearer ${login.headers()["set-auth-token"]}` };
  const phone = authenticator();

  const options = await (await newClient()).get("/api/auth/passkey/generate-register-options", { headers: bearer });
  expect(options.status(), await options.text()).toBe(200);
  const creation = await options.json();
  const challenge = { "x-passkey-challenge": options.headers()["x-passkey-challenge"] };
  expect(challenge["x-passkey-challenge"]).toBeTruthy();
  const saved = await (await newClient()).post("/api/auth/passkey/verify-registration", { headers: { ...bearer, ...challenge }, data: { response: phone.create(creation.challenge), name: "Android phone" } });
  expect(saved.status(), await saved.text()).toBe(200);

  const signIn = async (origin?: string) => {
    const start = await (await newClient()).get("/api/auth/passkey/generate-authenticate-options");
    const { challenge } = await start.json();
    return (await newClient()).post("/api/auth/passkey/verify-authentication", {
      headers: { "x-passkey-challenge": start.headers()["x-passkey-challenge"] },
      data: { response: phone.get(challenge, creation.user.id, origin) },
    });
  };
  expect((await signIn(`android:apk-key-hash:${b64(randomBytes(32))}`)).ok()).toBe(false);
  const done = await signIn();
  expect(done.status(), await done.text()).toBe(200);
  const token = done.headers()["set-auth-token"];
  expect((await (await newClient()).get("/api/dashboard", { headers: { authorization: `Bearer ${token}` } })).status()).toBe(200);

  const links = await (await (await newClient()).get("/.well-known/assetlinks.json")).json();
  expect(links[0].target).toMatchObject({ package_name: "app.ispentit.mobile", sha256_cert_fingerprints: [ANDROID_CERT_SHA256] });
});
