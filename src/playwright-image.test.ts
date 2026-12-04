import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Die CI-Jobs mit Browsern laufen im offiziellen Playwright-Container. Dessen
 * Browser passen nur zur gleichen Version von @playwright/test; weicht sie ab,
 * findet Playwright im Container keine passenden Browser.
 */
const WORKFLOWS = [
  ".github/workflows/quality.yml",
  ".github/workflows/design-references.yml",
];

function lockedPlaywrightVersion(): string {
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8")) as {
    packages: Record<string, { version?: string }>;
  };
  const version = lock.packages["node_modules/@playwright/test"]?.version;
  if (!version) throw new Error("@playwright/test fehlt in package-lock.json");
  return version;
}

describe("Playwright-Container in der CI", () => {
  it.each(WORKFLOWS)(
    "%s nutzt die Image-Version von @playwright/test",
    (file) => {
      const images = [
        ...readFileSync(file, "utf8").matchAll(
          /mcr\.microsoft\.com\/playwright:v([0-9.]+)-/g,
        ),
      ].map((match) => match[1]);
      expect(
        images.length,
        `${file} nutzt keinen Playwright-Container`,
      ).toBeGreaterThan(0);
      for (const version of images)
        expect(
          version,
          `Image-Version in ${file} an @playwright/test in package-lock.json angleichen`,
        ).toBe(lockedPlaywrightVersion());
    },
  );
});
