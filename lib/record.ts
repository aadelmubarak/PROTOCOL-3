export interface Entry { id: string; number: number | null; action: string; ms: string; hash: string; }

const sha256 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Works out every code again and compares. The first entry must be the one this phone saved when its visitor
 * joined, so an entry changed, removed or added since then is caught. Must match chain_audit() in schema.sql.
 */
export async function unchanged(entries: Entry[], saved: { id: string; hash: string }): Promise<boolean> {
  if (entries[0]?.id !== saved.id || entries[0].hash !== saved.hash) return false;
  for (let i = 1; i < entries.length; i++) {
    const e = entries[i];
    if (await sha256(`${entries[i - 1].hash}|${e.number ?? 0}|${e.action}|${e.ms}`) !== e.hash) return false;
  }
  return true;
}
