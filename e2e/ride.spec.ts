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

test.describe('手機配送', () => {
  test.use({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  test('直向觸控依序送出報紙和羊奶', async ({page})=>{
    test.setTimeout(210000);
    await page.goto('./');
    await page.getByRole('button',{name:'開始配送'}).tap();
    await expect(page.locator('.ride')).toBeVisible({timeout:40000});
    for(const [i,name] of ['報紙','羊奶'].entries()) {
      const button = page.locator('.throws button').nth(i);
      await expect(button).toContainText(name);
      const box = await button.boundingBox();
      await page.waitForSelector('.target.ready',{timeout:75000});
      await page.touchscreen.tap(box!.x+box!.width/2,box!.y+box!.height/2);
      await expect(page.locator('.route b')).toHaveText(String(i+1),{timeout:25000});
    }
    await expect(page.locator('.score strong').last()).toHaveText('2×');
    await page.getByRole('button',{name:'暫停'}).tap();
    await expect(page.getByRole('dialog')).toContainText('配送暫停');
  });
});
