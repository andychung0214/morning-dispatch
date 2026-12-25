import { available, bikeColors, equipped, level, restoreCollection, setOf, slots, tryOn } from '../src/app/game/wardrobe';

describe('造型解鎖', () => {
  test('新玩家可使用全套森林車手', () => {
    const starter = restoreCollection({});
    expect(starter).toEqual({ points: 0, outfit: setOf('classic'), bikeColor:'forest' });
    expect(level(starter.points)).toBe(1);
    expect(available(starter.outfit, starter.points)).toBe(true);
  });

  test.each([
    { id: 'street', points: 500, rank: 2 },
    { id: 'suit', points: 2000, rank: 3 },
    { id: 'shiba', points: 4500, rank: 4 },
    { id: 'space', points: 8000, rank: 5 },
    { id: 'duck', points: 13000, rank: 6 },
  ] as const)('累計 $points 分後解鎖第 $rank 級套裝及各部位', ({ id, points, rank }) => {
    expect(level(points - 1)).toBe(rank - 1);
    expect(level(points)).toBe(rank);
    expect(available(setOf(id), points - 1)).toBe(false);
    expect(available(setOf(id), points)).toBe(true);
    for (const slot of slots) {
      const preview = tryOn(setOf('classic'), slot, id);
      expect(equipped(preview, slot)).toBe(id);
      expect(available(preview, points - 1)).toBe(false);
      expect(available(preview, points)).toBe(true);
    }
  });

  test('混搭保留其他部位與原本造型，套用整套時替換全部六個部位', () => {
    const original = setOf('street');
    const mixed = tryOn(tryOn(original, 'head', 'shiba'), 'bag', 'suit');
    expect(mixed).toEqual({
      head: 'shiba', top: 'street', bottom: 'street', gloves: 'street', shoes: 'street', bag: 'suit',
    });
    expect(equipped(mixed, 'set')).toBeNull();
    expect(equipped(original, 'set')).toBe('street');
    expect(available(mixed, 4499)).toBe(false);
    expect(available(mixed, 4500)).toBe(true);
    const changed = tryOn(mixed, 'set', 'space');
    expect(changed).toEqual(setOf('space'));
    expect(equipped(changed, 'set')).toBe('space');
  });
});

describe('衣櫃存檔', () => {
  test('舊版最高分只在缺少累計分數時用來初始化', () => {
    expect(restoreCollection({ best: 2000 })).toEqual({ points: 2000, outfit: setOf('classic'), bikeColor:'forest' });
    expect(restoreCollection({ best: 2000, points: 0 }).points).toBe(0);
    const saved = { points: 4520, outfit: tryOn(setOf('suit'), 'head', 'shiba'), bikeColor:'wine' } as const;
    expect(restoreCollection({ ...saved, best: 2000 })).toEqual(saved);
  });

  test.each(bikeColors)('公路車塗裝 %s 不限分數，獨立儲存', bikeColor => {
    const saved=restoreCollection({points:0,bikeColor,outfit:setOf('suit')});
    expect(saved).toEqual({points:0,bikeColor,outfit:setOf('classic')});
  });

  test('無效車色回到森林綠並保留已解鎖的穿搭與得分', () => {
    const saved=restoreCollection({...JSON.parse('{"bikeColor":"unknown"}'),points:500,outfit:setOf('street')});
    expect(saved).toEqual({points:500,bikeColor:'forest',outfit:setOf('street')});
  });

  test('讀取不完整存檔時，僅將未知、缺少及尚未解鎖的部位復原為預設裝備', () => {
    const raw = JSON.parse('{"points":2000,"outfit":{"head":"duck","top":"suit","shoes":"street","bag":"unknown","gloves":1}}');
    expect(available(raw.outfit, 2000)).toBe(false);
    expect(restoreCollection(raw).outfit).toEqual({ ...setOf('classic'), top: 'suit', shoes: 'street' });
  });

  test.each([-1, 500.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('無效累計分數 %s 無法解鎖造型', points => {
    expect(restoreCollection({ points, outfit: setOf('duck') })).toEqual({ points: 0, outfit: setOf('classic'), bikeColor:'forest' });
  });
});
