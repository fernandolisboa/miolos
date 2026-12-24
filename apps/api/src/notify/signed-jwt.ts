const ALGORITHMS = {
  ES256: { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" },
  RS256: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
};

type Header = { alg: keyof typeof ALGORITHMS; typ?: "JWT"; kid?: string };

export async function signedJwt(
  pem: string,
  header: Header,
  claims: Record<string, string | number>,
): Promise<string> {
  const algorithm = ALGORITHMS[header.alg];
  const der = Buffer.from(
    pem.replaceAll(/-----(BEGIN|END) PRIVATE KEY-----/g, ""),
    "base64",
  );
  const key = await crypto.subtle.importKey("pkcs8", der, algorithm, false, [
    "sign",
  ]);
  const signed = [header, claims]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const signature = await crypto.subtle.sign(
    algorithm,
    key,
    new TextEncoder().encode(signed),
  );
  return `${signed}.${Buffer.from(signature).toString("base64url")}`;
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
