import { expect, test } from "@playwright/test";

test("storefront routes render and exclude packing navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /good business starts with a reliable supply/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /shop/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /packing/i })).toHaveCount(0);
});

test("shop search narrows the catalog and product details load", async ({ page }) => {
  await page.goto("/shop");
  await page.getByPlaceholder("Search lots, products, categories").fill("Lot P1");
  await expect(page.getByText("1 wholesale configurations")).toBeVisible();
  await page.locator('a[href="/product/lot-p1"]').first().click();
  await expect(page.getByRole("heading", { name: /bulk pallet/i })).toBeVisible();
});

test("contact form validates required information", async ({ page }) => {
  await page.goto("/contact-us");
  await page.getByRole("button", { name: /send wholesale inquiry/i }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
});

test("inquiry cart updates quantities and removes items", async ({ page }) => {
  await page.goto("/product/lot-a");
  await page.getByRole("button", { name: /add inquiry to cart/i }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByRole("heading", { name: /factory case/i })).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.locator(".qty-control").getByText("2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /remove factory case/i }).click();
  await expect(page.getByRole("heading", { name: /your cart is waiting/i })).toBeVisible();
});

test("checkout does not report payment success when provider configuration is absent", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: /checkout needs a confirmed shipping option/i })).toBeVisible();
  await expect(page.getByText(/request a wholesale quote/i)).toBeVisible();
});
