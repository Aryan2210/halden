import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: true });

import { chromium } from "playwright";
import { clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import fs from "node:fs";

const videoDir = "/private/tmp/claude-501/-Users-prakritisharma-wardwell/b587441b-5ab9-453a-84db-e2eab3adb360/scratchpad/video";
fs.mkdirSync(videoDir, { recursive: true });

await clerkSetup({ publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, secretKey: process.env.CLERK_SECRET_KEY });

const size = { width: 1000, height: 640 };
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: size,
  recordVideo: { dir: videoDir, size },
});
const page = await context.newPage();

const wait = (ms) => page.waitForTimeout(ms);

console.log("1/8 landing page");
await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
await wait(2600);

console.log("2/8 caregiver directory");
await page.goto("http://localhost:3000/caregivers", { waitUntil: "networkidle" });
await wait(2200);

console.log("3/8 caregiver profile — trust panel");
await Promise.all([
  page.waitForURL("**/caregivers/**"),
  page.getByRole("link", { name: /Amara Okafor/ }).first().click(),
]);
await page.waitForLoadState("networkidle");
await wait(1800);
await page.mouse.wheel(0, 260);
await wait(2600);
await page.mouse.wheel(0, 260);
await wait(1600);

console.log("4/8 sign up");
await page.goto("http://localhost:3000/sign-up", { waitUntil: "networkidle" });
await setupClerkTestingToken({ page });
await page.reload({ waitUntil: "networkidle" });
await wait(700);
const email = `wardwell.demo.${Date.now()}+clerk_test@example.com`;
await page.getByLabel("Email address").pressSequentially(email, { delay: 12 });
await page.getByLabel("Password", { exact: true }).pressSequentially("Sandbox-Passw0rd!42", { delay: 18 });
await wait(500);
await page.getByRole("button", { name: "Continue", exact: true }).click();
await wait(2800);
const codeInput = page.locator('input[name="code"], input[autocomplete="one-time-code"]');
if (await codeInput.first().isVisible().catch(() => false)) {
  await codeInput.first().pressSequentially("424242", { delay: 60 });
  await wait(1800);
}
await page.waitForURL("**/onboarding", { timeout: 15000 });

console.log("5/8 onboarding as a family");
await wait(800);
await page.getByText("I need care").click();
await wait(600);
await page.getByLabel(/your name/i).pressSequentially("The Demo Family", { delay: 25 });
await wait(400);
await page.getByLabel(/city/i).pressSequentially("Seattle", { delay: 25 });
await wait(600);
await page.getByRole("button", { name: /finish setup/i }).click();
await page.waitForURL("**/dashboard", { timeout: 15000 });
await wait(1600);

console.log("6/8 post a care need");
await page.goto("http://localhost:3000/postings/new", { waitUntil: "networkidle" });
await wait(600);
await page.locator('select[name="careType"]').selectOption("CHILDCARE");
await wait(400);
await page.locator('input[name="title"]').pressSequentially("After-school pickup, Tue/Thu", { delay: 15 });
await wait(300);
await page.locator('textarea[name="description"]').pressSequentially("Need reliable pickup and care two afternoons a week.", { delay: 10 });
await wait(800);
await page.getByRole("button", { name: /post need/i }).click();
await page.waitForLoadState("networkidle");
await wait(1800);

console.log("7/8 message a caregiver");
await page.goto("http://localhost:3000/caregivers", { waitUntil: "networkidle" });
await wait(1000);
await Promise.all([
  page.waitForURL("**/caregivers/**"),
  page.getByRole("link", { name: /Amara Okafor/ }).first().click(),
]);
await page.waitForLoadState("networkidle");
await wait(1200);
await page.getByRole("button", { name: "Message" }).click();
await page.waitForURL("**/messages/**", { timeout: 10000 });
await page.waitForLoadState("networkidle");
await wait(600);
await page.locator('input[name="body"]').pressSequentially("Hi Amara — are you free Tuesday afternoons for pickup?", { delay: 14 });
await wait(500);
await page.getByRole("button", { name: "Send" }).click();
await wait(2400);

console.log("8/8 report a concern (always-visible entry point)");
await page.goto("http://localhost:3000/incidents/new", { waitUntil: "networkidle" });
await wait(2400);

await context.close();
await browser.close();

const files = fs.readdirSync(videoDir).filter((f) => f.endsWith(".webm"));
console.log("recorded:", files);
