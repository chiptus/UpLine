import type { Page } from "@playwright/test";

/** Resolves once the app's write to `table` succeeds, before any reload. */
export function waitForWrite(page: Page, table: string) {
  return page.waitForResponse(
    (response) =>
      response.url().includes(`/rest/v1/${table}`) &&
      response.request().method() !== "GET" &&
      response.ok(),
  );
}

/** Collects every write request to `table` made from now on. */
export function recordWrites(page: Page, table: string) {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes(`/rest/v1/${table}`) &&
      request.method() !== "GET" &&
      request.method() !== "HEAD"
    ) {
      writes.push(`${request.method()} ${request.url()}`);
    }
  });
  return writes;
}
