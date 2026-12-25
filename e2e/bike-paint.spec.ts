import { expect, test, type Page } from '@playwright/test';

const storageKey = 'morning-dispatch.v1';

async function openPaint(page: Page) {
  await page.getByRole('button', { name: '騎士衣櫃', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '騎士衣櫃' });
  await dialog.getByRole('button', { name: '車色', exact: true }).click();
  await expect(dialog.locator('.waiting')).toHaveCount(0, { timeout: 20000 });
  return (name: string) => dialog.getByRole('button', { name, exact: true });
}

test('新手可試選全部車色，還原及關閉都不會覆寫森林綠', async ({ page }) => {
  await page.goto('./');
  const button = await openPaint(page);
  await expect(button('森林綠，已裝備')).toHaveAttribute('aria-pressed', 'true');
  for (const color of ['酒紅色', '倫敦藍', '聰穎黃']) {
    await button(color).click();
    await expect(button(color)).toHaveAttribute('aria-pressed', 'true');
    await expect(button('套用造型')).toBeEnabled();
  }
  await button('還原').click();
  await button('車色').click();
  await expect(button('森林綠，已裝備')).toHaveAttribute('aria-pressed', 'true');
  await button('酒紅色').click();
  await button('關閉').click();
  await openPaint(page);
  await expect(button('森林綠，已裝備')).toHaveAttribute('aria-pressed', 'true');
});

test('車色與混搭可一併儲存，單獨換色會保留衣物及進度', async ({ page }) => {
  await page.addInitScript(key => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ best: 500 }));
  }, storageKey);
  await page.goto('./');
  const button = await openPaint(page);
  await button('倫敦藍').click();
  await button('上衣').click();
  await button('橘紅連帽衫').click();
  await button('套用造型').click();
  await page.reload();
  await openPaint(page);
  await expect(button('倫敦藍，已裝備')).toHaveAttribute('aria-pressed', 'true');
  await button('聰穎黃').click();
  await button('套用造型').click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
  expect(saved).toMatchObject({ bikeColor: 'yellow', points: 500, outfit: { top: 'street', head: 'classic' } });
});

test.describe('手機車色', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('直向和橫向都可點選，四張公路車縮圖完整顯示', async ({ page }) => {
    await page.goto('./');
    const button = await openPaint(page);
    const images = page.locator('.pieces img');
    await expect(images).toHaveCount(4);
    await expect.poll(() => images.evaluateAll(nodes =>
      nodes.every(node => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0)
    )).toBe(true);
    for (const [width, height, color] of [[390, 844, '酒紅色'], [844, 390, '聰穎黃'], [320, 568, '倫敦藍']] as const) {
      await page.setViewportSize({ width, height });
      await button(color).tap();
      await expect(button(color)).toHaveAttribute('aria-pressed', 'true');
      const clear = await images.evaluateAll(nodes => nodes.every(image =>
        image.getBoundingClientRect().bottom <= image.parentElement!.querySelector('.label')!.getBoundingClientRect().top + 1
      ));
      expect(clear).toBe(true);
      for (const item of await page.locator('.pieces button, .pieces img, .confirm').all()) {
        await expect(item).toBeInViewport({ ratio: 0.98 });
      }
    }
  });
});
