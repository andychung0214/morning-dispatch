import { expect, test, type Page } from '@playwright/test';

const storageKey = 'morning-dispatch.v1';

async function openWithRecord(page: Page, best: number) {
  // 僅放入舊版單趟紀錄，重新整理時保留遊戲自己寫入的進度及衣著。
  await page.addInitScript(({ key, best }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify({ best }));
  }, { key: storageKey, best });
  await page.goto('./');
}

async function openWardrobe(page: Page) {
  await page.getByRole('button', { name: '騎士衣櫃', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '騎士衣櫃' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.waiting')).toHaveCount(0, { timeout: 20000 });
  await expect(dialog.locator('canvas')).toBeVisible();
  return dialog;
}

test('新手能試穿鎖定套裝和單品，離開試穿後仍穿著原有服裝', async ({ page }) => {
  await page.goto('./');
  const dialog = await openWardrobe(page);
  await expect(dialog.locator('.level')).toContainText('LV.1');
  await dialog.getByRole('button', { name: /街頭假日.*500 分解鎖/ }).click();
  await expect(dialog.locator('.caption')).toContainText('試穿中');
  await expect(dialog.getByRole('button', { name: '還差 500 分' })).toBeDisabled();
  await dialog.getByRole('button', { name: '頭部' }).click();
  await expect(dialog.getByRole('button', { name: /象牙白安全帽/ })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: /鴨王皇冠/ }).click();
  await expect(dialog.locator('.confirm')).toBeDisabled();
  await dialog.getByRole('button', { name: '全身' }).click();
  await dialog.getByRole('button', { name: '向右旋轉' }).click();
  await dialog.getByRole('button', { name: '還原' }).click();
  await expect(dialog.locator('.caption')).toHaveText('森林車手');
  await expect(dialog.getByRole('button', { name: '套用造型' })).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('舊版最高分解鎖三套服裝，關閉會捨棄試穿，套用後保留六個部位的混搭', async ({ page }) => {
  await openWithRecord(page, 2000);
  const dialog = await openWardrobe(page);
  await expect(dialog.locator('.level')).toContainText('LV.3');
  await dialog.getByRole('button', { name: '紳士專送', exact: true }).click();
  await dialog.getByRole('button', { name: '關閉' }).click();
  await openWardrobe(page);
  await expect(dialog.locator('.caption')).toHaveText('森林車手');
  const parts = [
    ['頭部', '紳士禮帽'], ['上衣', '橘紅連帽衫'], ['下身', '西裝長褲'],
    ['手套', '街頭手套'], ['鞋襪', '亮面皮鞋'], ['背包', '休閒背包'],
  ];
  for (const [tab, item] of parts) {
    await dialog.getByRole('button', { name: tab, exact: true }).click();
    await dialog.getByRole('button', { name: item, exact: true }).click();
  }
  await dialog.getByRole('button', { name: '套裝', exact: true }).click();
  await expect(dialog.locator('.caption')).toHaveText('自由混搭');
  await dialog.getByRole('button', { name: '套用造型' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await openWardrobe(page);
  await expect(dialog.locator('.caption')).toHaveText('自由混搭');
  for (const [tab, item] of parts) {
    await dialog.getByRole('button', { name: tab, exact: true }).click();
    await expect(dialog.getByRole('button', { name: item + '，已裝備' })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('在另一個分頁調整音效時保留解鎖進度和裝備', async ({ page, context }) => {
  await page.goto('./');
  const second = await context.newPage();
  await openWithRecord(second, 2000);
  const wardrobe = await openWardrobe(second);
  await wardrobe.getByRole('button', { name: '紳士專送', exact: true }).click();
  await wardrobe.getByRole('button', { name: '套用造型' }).click();
  await second.close();
  await expect(page.locator('.closet')).toContainText('LV.3');
  await page.getByRole('button', { name: '關閉音效' }).click();
  await page.reload();
  const loaded = await openWardrobe(page);
  await expect(loaded.getByRole('button', { name: '紳士專送，已裝備' })).toHaveAttribute('aria-pressed', 'true');
});

test.describe('手機衣櫃', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('直向和橫向都能操作預覽、切換部位，所有縮圖可載入且按鈕未被裁切', async ({ page }) => {
    await page.goto('./');
    const dialog = await openWardrobe(page);
    for (const tab of ['套裝', '頭部', '上衣', '下身', '手套', '鞋襪', '背包']) {
      await dialog.getByRole('button', { name: tab, exact: true }).tap();
      const thumbnails = dialog.locator('.pieces img');
      await expect(thumbnails).toHaveCount(6);
      await expect.poll(() => thumbnails.evaluateAll(images =>
        images.every(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)
      )).toBe(true);
    }
    for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(viewport);
      await dialog.getByRole('button', { name: '向左旋轉' }).tap();
      const clipped = await dialog.evaluate(root => {
        const panel = root.getBoundingClientRect();
        return Array.from(root.querySelectorAll('button, canvas')).filter(node => {
          const box = node.getBoundingClientRect();
          return box.width < 1 || box.height < 1 ||
            box.left < Math.max(0, panel.left) - 1 || box.top < Math.max(0, panel.top) - 1 ||
            box.right > Math.min(innerWidth, panel.right) + 1 || box.bottom > Math.min(innerHeight, panel.bottom) + 1;
        }).map(node => node.getAttribute('aria-label') || node.textContent?.trim());
      });
      expect(clipped).toEqual([]);
    }
  });
});

test('桌機以原生 1080p 配送，首戶命中立即解鎖，暫停中套用新造型再繼續', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openWithRecord(page, 450);
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByRole('switch', { name: '顯示解析度與 FPS' }).click();
  await page.getByRole('button', { name: '完成' }).click();
  await page.getByRole('button', { name: '開始配送' }).click();
  await expect(page.locator('.ride')).toBeVisible({ timeout: 40000 });
  const buffer = () => page.locator('main > canvas').evaluate(canvas => {
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2')!;
    return [gl.drawingBufferWidth, gl.drawingBufferHeight];
  });
  expect(await buffer()).toEqual([1920, 1080]);
  await page.locator('.target.ready').waitFor({ timeout: 65000 });
  await page.keyboard.press('j');
  await expect(page.getByRole('status')).toContainText('已解鎖「街頭假日」', { timeout: 25000 });
  await expect(page.locator('.stats')).toHaveText(/1920\s*×\s*1080\s+[1-9]\d* FPS/);
  const earned = Number(await page.locator('.score strong').first().textContent());
  expect(earned).toBeGreaterThanOrEqual(100);
  await page.keyboard.press('p');
  await expect(page.getByRole('dialog', { name: '配送暫停' })).toBeVisible();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByRole('button', { name: '流暢', exact: true }).click();
  expect((await buffer())[0]).toBeLessThan(1920);
  await page.getByRole('button', { name: '精緻', exact: true }).click();
  expect(await buffer()).toEqual([1920, 1080]);
  await page.getByRole('button', { name: '完成' }).click();
  const dialog = await openWardrobe(page);
  await expect(dialog.locator('.level')).toContainText('累計 ' + (450 + earned) + ' 分');
  await dialog.getByRole('button', { name: '街頭假日', exact: true }).click();
  await dialog.getByRole('button', { name: '車色', exact: true }).click();
  await dialog.getByRole('button', { name: '聰穎黃', exact: true }).click();
  await dialog.getByRole('button', { name: '套用造型' }).click();
  await page.getByRole('button', { name: '繼續配送' }).click();
  await expect(page.locator('.route b')).toHaveText('1');
  await expect(page.locator('.target')).toContainText('羊奶');
  expect(await buffer()).toEqual([1920, 1080]);
  await page.reload();
  await openWardrobe(page);
  await expect(dialog.getByRole('button', { name: '街頭假日，已裝備' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: '車色', exact: true }).click();
  await expect(dialog.getByRole('button', { name: '聰穎黃，已裝備' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('.level')).toContainText('累計 ' + (450 + earned) + ' 分');
  expect(errors).toEqual([]);
});
