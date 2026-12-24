import { expect, test } from '@playwright/test';

test('玩法說明列出配送規則與操作，可用按鈕或 Escape 關閉', async ({ page }) => {
  await page.goto('./');
  const help = page.getByRole('button', { name: '玩法說明' });
  const dialog = page.getByRole('dialog', { name: '玩法說明' });
  await help.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('18 戶別墅');
  await expect(dialog).toContainText('WASD');
  await expect(dialog).toContainText(/投擲報紙\s*J/);
  await expect(dialog).toContainText(/投擲羊奶\s*K/);
  await expect(dialog).toContainText('觸控操作');
  await dialog.getByRole('button', { name: '知道了' }).click();
  await expect(dialog).toBeHidden();
  await help.click();
  await dialog.getByRole('button', { name: '關閉' }).click();
  await expect(dialog).toBeHidden();
  await help.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('main')).toHaveAttribute('data-mode', 'home');
});

test('靜音會保留，首頁與設定中的音效開關同步', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: '關閉音效' }).click();
  await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: '開啟音效' })).toBeVisible();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  const sound = page.getByRole('switch', { name: '遊戲音效' });
  await expect(sound).not.toBeChecked();
  await sound.click();
  await expect(sound).toBeChecked();
  await page.getByRole('button', { name: '完成' }).click();
  await expect(page.getByRole('button', { name: '關閉音效' })).toBeVisible();
});

test('切換介面主題和畫面品質，重新整理後仍套用選擇', async ({ page }) => {
  await page.goto('./');
  const settings = page.getByRole('button', { name: '遊戲設定' });
  const dialog = page.getByRole('dialog', { name: '遊戲設定' });
  const choice = (name: string) => dialog.getByRole('button', { name, exact: true });
  await settings.click();
  await expect(choice('森林綠')).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('自動')).toHaveAttribute('aria-pressed', 'true');
  await choice('酒紅色').click();
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'wine');
  await choice('倫敦藍').click();
  await choice('流暢').click();
  await choice('完成').click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByRole('main')).toHaveAttribute('data-theme', 'blue');
  await settings.click();
  await expect(choice('倫敦藍')).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('流暢')).toHaveAttribute('aria-pressed', 'true');
  await expect(choice('自動')).toHaveAttribute('aria-pressed', 'false');
});

for (const [device, width, height] of [
  ['桌機', 1440, 900], ['平板', 820, 1180], ['手機直向', 375, 812], ['手機橫向', 844, 390],
] as const) {
  test(`${device}首頁標題、功能按鈕與紀錄完整顯示`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Morning Dispatch' })).toBeVisible();
    await expect(page.getByRole('button', { name: '開始配送' })).toBeVisible();
    await expect(page.getByRole('button', { name: '玩法說明' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // 首頁採固定定位，另檢查各元素邊界，避免溢出被隱藏而未產生捲軸。
    const clipped = await page.locator('header, h1, .location, button, footer').evaluateAll(elements =>
      elements.filter(element => {
        const box = element.getBoundingClientRect();
        return box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1;
      }).map(element => element.getAttribute('aria-label') || element.textContent?.trim()),
    );
    expect(clipped).toEqual([]);
    const overflow = await page.locator('.home').evaluate(home => ({
      x: home.scrollWidth - home.clientWidth, y: home.scrollHeight - home.clientHeight,
    }));
    expect(overflow).toEqual({ x: 0, y: 0 });
  });
}

test('首頁 SEO、Open Graph、遊戲結構化資料與網站地圖使用公開網址', async ({ page }) => {
  const live = 'https://andychung0214.github.io/morning-dispatch/';
  await page.goto('./');
  await expect(page).toHaveTitle(/朝日速遞.*Morning Dispatch/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /報紙與羊奶/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', live);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', live);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', live + 'cover.jpg');
  const schema = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(schema!)).toMatchObject({ '@type': 'VideoGame', url: live, inLanguage: 'zh-Hant' });
  const robots = await page.request.get('./robots.txt');
  const sitemap = await page.request.get('./sitemap.xml');
  expect(robots.ok()).toBeTruthy();
  expect(sitemap.ok()).toBeTruthy();
  expect(await robots.text()).toContain('Sitemap: ' + live + 'sitemap.xml');
  expect(await sitemap.text()).toContain('<loc>' + live + '</loc>');
});
