import { test as base, type BrowserContext, type Page } from "@playwright/test";
import { signIn } from "../utils/login";

type Fixtures = {
  /** Opens a signed-in user in its own context, closed when the test ends. */
  newUser: () => Promise<{ page: Page; email: string }>;
};

export const test = base.extend<Fixtures>({
  newUser: async ({ browser, baseURL, storageState }, provide) => {
    const contexts: BrowserContext[] = [];

    await provide(async () => {
      const context = await browser.newContext({ baseURL, storageState });
      // Tracked before signing in, so a failed sign-in is closed too.
      contexts.push(context);
      const page = await context.newPage();
      return { page, email: await signIn(page) };
    });

    await Promise.all(contexts.map((context) => context.close()));
  },
});
