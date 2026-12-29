import { expect, test } from "@playwright/test";
import { destinationFor } from "../../components/site/destinations";
import { readFileSync } from "node:fs";

const sitemap = readFileSync("app/sitemap.ts", "utf8");
const routes = Array.from(
  sitemap.matchAll(/path:\s*'([^']+)'/g),
  (match) => match[1],
);
const workflows = [
  "/supplier/track",
  "/become-a-supplier",
  "/seller/apply",
  "/seller/login",
  "/seller/application/track",
  "/notifications",
  "/partner-portal",
  "/account",
  "/support/contact",
  "/forgot-password",
  "/newsletter/unsubscribe",
  "/help/email-verification",
  "/blog/article",
  "/aio/developers/console",
];
test("the editable public site has three useful actions on each route", () => {
  expect(routes.length).toBeGreaterThan(25);
  for (const path of [
    ...routes.filter((route) => route !== "/aio/chat"),
    ...workflows,
  ]) {
    const entry = destinationFor(path);
    expect(entry, path).toBeDefined();
    const targets = entry!.links.map(([href]) => href);
    expect(new Set(targets).size, path).toBe(3);
    expect(targets, path).not.toContain(path);
    expect(targets, path).not.toContain(entry!.target);
    for (const href of targets)
      expect(href).toMatch(
        /^(?:\/(?!\/|api\/|admin\/)|#(?:cookie-settings|site-search)$|https:\/\/(?:amazon\.com|snuzeiiii\.auronixcommerce\.com)\/)/,
      );
  }
});
test("public navigation is absent from private routes, chat and unknown paths", () => {
  for (const path of [
    "/admin",
    "/admin/aio",
    "/aio/chat",
    "/support/chat",
    "/seller/dashboard",
    "/seller/activate/secret",
    "/not-a-page",
    "/api/contact",
  ]) {
    expect(destinationFor(path), path).toBeUndefined();
  }
});
test("seller and supplier status links stay separate", () => {
  expect(destinationFor("/seller")!.links[1][0]).toBe(
    "/seller/application/track",
  );
  for (const path of ["/supplier", "/become-a-supplier"])
    expect(destinationFor(path)!.links[0][0]).toBe("/supplier/track");
});
