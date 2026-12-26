import { test as base, type Page, type TestInfo } from "@playwright/test";
import { signIn } from "../utils/login";

type Fixtures = {
  /** Opens a signed-in user in its own context, closed when the test ends. */
  newUser: () => Promise<{ page: Page; email: string }>;
};

export const test = base.extend<Fixtures>({
  newUser: async (
    { browser, baseURL, storageState, video },
    provide,
    testInfo,
  ) => {
    const pages: Page[] = [];
    // Playwright applies the `video` option to its built-in context only.
    const videoMode = typeof video === "string" ? video : video.mode;
    const recording =
      videoMode === "off" ? {} : { recordVideo: { dir: testInfo.outputDir } };

    await provide(async () => {
      const context = await browser.newContext({
        baseURL,
        storageState,
        ...recording,
      });
      const page = await context.newPage();
      // Tracked before signing in, so a failed sign-in is closed and recorded too.
      pages.push(page);
      return { page, email: await signIn(page) };
    });

    for (const [index, page] of pages.entries()) {
      await page.context().close();
      await keepVideoOnFailure(page, testInfo, `user-${index + 1}-video`);
    }
  },
});

async function keepVideoOnFailure(
  page: Page,
  testInfo: TestInfo,
  name: string,
) {
  const video = page.video();
  if (!video) return;

  if (testInfo.status === testInfo.expectedStatus) {
    await video.delete();
    return;
  }

  // saveAs waits for the file to be written; path() does not.
  const path = testInfo.outputPath(`${name}.webm`);
  await video.saveAs(path);
  await testInfo.attach(name, { path, contentType: "video/webm" });
}
