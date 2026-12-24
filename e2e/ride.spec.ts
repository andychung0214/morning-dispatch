import { test, expect } from '@playwright/test';

test('實際 WebGL 場景可騎乘、控速、投遞、暫停並回到首頁', async ({ page }) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if(msg.type()==='error') errors.push(msg.text()); });
  await page.setViewportSize({width: 768, height: 484});
  await page.goto('./');
  await page.getByRole('button',{name:'開始配送'}).click();
  await expect(page.locator('.ride')).toBeVisible({timeout:40000});
  await expect(page.locator('.target')).toContainText('報紙');
  await page.keyboard.down('w');
  await expect(page.locator('.speed strong')).not.toHaveText(/^(22|23)$/,{timeout:25000});
  await page.keyboard.up('w');
  await expect(page.locator('.target.ready')).toBeVisible({timeout:75000});
  await page.keyboard.press('j');
  await expect(page.locator('.score strong').first()).not.toHaveText('0',{timeout:30000});
  await page.keyboard.press('p');
  await expect(page.getByRole('dialog')).toContainText('配送暫停');
  await page.getByRole('button',{name:'繼續配送'}).click();
  await expect(page.locator('.ride')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'回到首頁'}).click();
  await expect(page.locator('.home')).toBeVisible();
  expect(errors).toEqual([]);
});
