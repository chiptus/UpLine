import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";
import base from "../../../playwright.config";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

// Cloud containers ship one Chromium, usually not the build this Playwright
// version pins, and no Firefox or WebKit. Those two run in CI only.
const CHROMIUM_PROJECTS = ["chromium", "Mobile Chrome", "cookie-consent"];

export default defineConfig({
  ...base,
  testDir: path.join(root, "tests/e2e"),
  outputDir: path.join(root, "test-results"),
  reporter: "line",
  webServer: { ...base.webServer!, cwd: root },
  projects: base.projects!.filter(({ name }) =>
    CHROMIUM_PROJECTS.includes(name!),
  ),
  use: {
    ...base.use,
    // Recording needs an ffmpeg build the containers don't have.
    video: "off",
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
});
