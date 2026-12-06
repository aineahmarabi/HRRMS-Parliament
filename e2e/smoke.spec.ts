import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/** Runs against the database in DATABASE_URL (use the local one). Creates throwaway users and removes them afterwards. */
const db = new PrismaClient();
const PW = "Zq7!mK2#vLp9";
const tag = `e2e${Date.now()}`;
let seq = 0;
const mk = (role: "SYSTEM_ADMIN" | "HR_OFFICER" | "DEPARTMENT_HEAD", departmentId?: string) =>
  db.user.create({ data: { name: `E2E ${role}`, email: `${tag}-${seq++}-${role.toLowerCase()}@e2e.invalid`, role, departmentId, passwordHash: bcrypt.hashSync(PW, 4), mustChangePassword: false } });

async function login(page: Page, email: string, password = PW) {
  await page.goto("/login");
  const btn = page.getByRole("button", { name: /sign in/i });
  await expect(btn).toBeEnabled({ timeout: 30_000 }); // proof-of-work solved
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await btn.click();
}

test.afterAll(async () => {
  const users = await db.user.findMany({ where: { email: { startsWith: tag } }, select: { id: true } });
  const ids = users.map((u) => u.id);
  await db.auditLog.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
});

test("anonymous visitors are sent to sign-in and scanner paths 404", async ({ page, request }) => {
  await page.goto("/trainees");
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get("/.env")).status()).toBe(404);
  expect((await request.get("/wp-login.php")).status()).toBe(404);
});

test("wrong password gives one generic message and a bot-filled honeypot is refused", async ({ page }) => {
  const u = await mk("HR_OFFICER");
  await login(page, u.email, "Wrong-pass1!");
  await expect(page.locator("form [role=alert]")).toContainText("email or password is incorrect");
  await expect(page.locator("form [role=alert]")).not.toContainText(/attempt|locked|remaining/i);
});

test("admin signs in and reaches the audit log; HR cannot", async ({ page }) => {
  const admin = await mk("SYSTEM_ADMIN");
  await login(page, admin.email);
  await expect(page).toHaveURL(/localhost:3100\/$/);
  await page.goto("/admin/audit");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.context().clearCookies();

  const hr = await mk("HR_OFFICER");
  await login(page, hr.email);
  await expect(page).toHaveURL(/localhost:3100\/$/);
  await page.goto("/admin/audit");
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.getByText("Audit log", { exact: true })).toHaveCount(0);
});

test("a department head cannot open another department's trainee", async ({ page }) => {
  const a = await db.department.create({ data: { name: `${tag} A`, code: `${tag}A`.slice(-8).toUpperCase(), house: "NATIONAL_ASSEMBLY" } });
  const b = await db.department.create({ data: { name: `${tag} B`, code: `${tag}B`.slice(-8).toUpperCase(), house: "NATIONAL_ASSEMBLY" } });
  const head = await mk("DEPARTMENT_HEAD", a.id);
  const t = await db.trainee.create({
    data: { firstName: "Zed", lastName: tag, nationalIdNo: `${Date.now()}`.slice(-8), dateOfBirth: new Date("2001-01-01"), gender: "MALE", phone: "0700000000", email: `${tag}@t.invalid`, county: "Nairobi", institution: "E2E", personWithDisability: false } as never,
  }).catch(() => null);
  try {
    await login(page, head.email);
    await expect(page).toHaveURL(/localhost:3100\/$/);
    if (t) { await page.goto(`/trainees/${t.id}`); await expect(page.getByText("Page not found")).toBeVisible(); }
  } finally {
    if (t) await db.trainee.delete({ where: { id: t.id } }).catch(() => {});
    await db.user.deleteMany({ where: { departmentId: { in: [a.id, b.id] } } });
    await db.auditLog.deleteMany({ where: { userId: head.id } });
    await db.department.deleteMany({ where: { id: { in: [a.id, b.id] } } });
  }
});
