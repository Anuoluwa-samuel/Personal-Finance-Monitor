import { ANDROID_PACKAGE, androidFingerprints } from "@/lib/android";
import { env } from "@/lib/env";

/** Android reads this to confirm the app may use this site's passkeys. */
export function GET() {
  const fingerprints = androidFingerprints(env.ANDROID_CERT_SHA256);
  return Response.json(
    fingerprints.length
      ? [
          {
            relation: ["delegate_permission/common.get_login_creds", "delegate_permission/common.handle_all_urls"],
            target: { namespace: "android_app", package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: fingerprints },
          },
        ]
      : [],
  );
}
