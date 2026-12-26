import {
  test as base,
  type BrowserContext,
  type TestInfo,
  type Video,
} from "@playwright/test";
import { signIn } from "../utils/login";

type Fixtures = {
  /** Opens a signed-in user in its own context, closed when the test ends. */
  newUser: () => Promise<Awaited<ReturnType<typeof openUser>>>;
};

type OpenContext = { context: BrowserContext; video: Video | null };

export const test = base.extend<Fixtures>({
  newUser: async (
    { browser, baseURL, storageState, video },
    provide,
    testInfo,
  ) => {
    const opened: OpenContext[] = [];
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
      return openUser(context, opened);
    });

    // Settled, so one user's failure cannot skip another's cleanup.
    const results = await Promise.allSettled(
      opened.map((entry, index) =>
        closeKeepingVideo(entry, testInfo, `user-${index + 1}-video`),
      ),
    );
    const failure = results.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
  },
});

// Tracks the context before anything can throw, so it is always closed.
async function openUser(context: BrowserContext, opened: OpenContext[]) {
  const entry: OpenContext = { context, video: null };
  opened.push(entry);

  const page = await context.newPage();
  entry.video = page.video();

  return { page, email: await signIn(page) };
}

async function closeKeepingVideo(
  { context, video }: OpenContext,
  testInfo: TestInfo,
  name: string,
) {
  await context.close();
  if (!video) return;

  if (testInfo.status !== testInfo.expectedStatus) {
    // saveAs waits for the file to be written; path() does not.
    const path = testInfo.outputPath(`${name}.webm`);
    await video.saveAs(path);
    await testInfo.attach(name, { path, contentType: "video/webm" });
  }
  await video.delete();
}
