import { bufferSize, DetailController, type Detail } from '../src/app/game/graphics';

describe('繪製解析度', () => {
  test('桌機自動模式各細節等級及精緻模式均保留原生 1080p', () => {
    const fullHD = { width: 1920, height: 1080 };
    for (const detail of [0, 1, 2] as const) {
      expect(bufferSize(1920, 1080, 1, 'auto', detail)).toEqual(fullHD);
    }
    expect(bufferSize(1920, 1080, 1, 'high', 0)).toEqual(fullHD);
    expect(bufferSize(1280, 720, 1, 'high', 0)).toEqual(fullHD);
    expect(bufferSize(960, 540, 2, 'auto', 2)).toEqual(fullHD);
    expect(bufferSize(960, 540, 2, 'high', 0)).toEqual(fullHD);
  });

  test('高像素密度桌機保留長寬比，重負載下仍達到 1080p', () => {
    const size = bufferSize(1920, 1080, 2, 'auto', 2);
    expect(size.width).toBeGreaterThanOrEqual(1920);
    expect(size.height).toBeGreaterThanOrEqual(1080);
    expect(size.width / size.height).toBeCloseTo(16 / 9);
  });

  test('手機直向保留原有自動繪製比例，手動精緻模式可增加細節', () => {
    const auto = bufferSize(390, 844, 3, 'auto', 2);
    expect(auto).toEqual({ width: 332, height: 717 });
    expect(bufferSize(390, 844, 3, 'high', 0).width).toBeGreaterThan(auto.width);
  });

  test('桌機選擇流暢模式可手動降低像素負擔', () => {
    const size = bufferSize(1920, 1080, 1, 'low', 2);
    expect(size.width).toBeLessThan(1920);
    expect(size.width / size.height).toBeCloseTo(16 / 9);
  });
});

// 模擬固定幀率一段時間，只記下實際發生的細節切換。
function simulate(controller: DetailController, fps: number, seconds: number) {
  const changes: Detail[] = [];
  for (let i = 0; i < fps * seconds; i++) {
    if (controller.sample(1 / fps)) changes.push(controller.detail);
  }
  return changes;
}

describe('自動調整場景細節', () => {
  test('短暫停頓不降級，持續低幀率時降級，幀率穩定後逐級恢復', () => {
    const controller = new DetailController();
    controller.reset('auto', false);
    expect(controller.detail).toBe(1);
    simulate(controller, 60, 1);
    expect(controller.sample(0.1)).toBe(false);
    expect(simulate(controller, 60, 1)).toEqual([]);
    expect(simulate(controller, 25, 5)).toEqual([2]);
    expect(simulate(controller, 60, 2)).toEqual([]);
    expect(simulate(controller, 60, 16)).toEqual([1, 0]);
    expect(simulate(controller, 25, 10)).toEqual([1, 2]);
  });

  test.each([
    { mode: 'high', compact: false, detail: 0 },
    { mode: 'low', compact: false, detail: 2 },
    { mode: 'auto', compact: true, detail: 2 },
  ] as const)('手動或手機模式不因幀率反覆切換（$mode，手機 $compact）', ({ mode, compact, detail }) => {
    const controller = new DetailController();
    controller.reset(mode, compact);
    expect(simulate(controller, 20, 8)).toEqual([]);
    expect(simulate(controller, 60, 16)).toEqual([]);
    expect(controller.detail).toBe(detail);
  });
});
