/** A name no other test or earlier run uses, so tests can share a database. */
export function uniqueName(label: string) {
  return `${label} ${uniqueSuffix()}`;
}

export function uniqueSuffix() {
  return crypto.randomUUID().slice(0, 8);
}
