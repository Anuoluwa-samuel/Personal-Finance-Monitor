/**
 * What identifies the Android app to passkeys. The fingerprint is the SHA-256 of the certificate the APK is signed
 * with; it is public. Set ANDROID_CERT_SHA256 to override it (comma-separated for more than one).
 */
export const ANDROID_PACKAGE = "app.ispentit.mobile";
const SIGNING_CERT_SHA256 = "17:B5:21:91:92:E5:F4:89:A1:18:FE:74:2E:A6:DB:EB:06:4B:EF:B4:54:1B:62:2E:DB:FF:F7:32:2E:66:A5:06";

export function androidFingerprints(value: string | undefined = SIGNING_CERT_SHA256): string[] {
  return value.split(",").map((f) => f.trim().toUpperCase()).filter((f) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f));
}

/** The origin Android reports for a passkey made or used inside an app signed with that certificate. */
export const androidOrigin = (fingerprint: string) => `android:apk-key-hash:${Buffer.from(fingerprint.replaceAll(":", ""), "hex").toString("base64url")}`;
