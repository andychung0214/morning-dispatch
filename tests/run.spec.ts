import { Run, finishLine, route, stopCount } from '../src/app/game/run';
import { bend, yaw } from '../src/app/game/path';

describe('投遞路線', () => {
  test.each([0, 0.5, 0.999])('洗牌後保留起始教學順序與各批數量（亂數 %s）', seed => {
    const stops = route(() => seed);
    expect(stops).toHaveLength(18);
    expect(stops.slice(0, 2).map(stop => stop.item)).toEqual(['paper', 'milk']);
    for (let i = 2; i < stops.length; i += 4) {
      expect(stops.slice(i, i + 4).map(stop => stop.item).sort())
        .toEqual(['milk', 'milk', 'paper', 'paper']);
    }
    expect(new Set(stops.map(stop => stop.side))).toEqual(new Set([-1, 1]));
  });

  test.each([
    { pace: -1, fps: 30, mode: '煞車' },
    { pace: 0, fps: 60, mode: '巡航' },
    { pace: 1, fps: 24, mode: '加速' },
  ])('$mode 時按提示投擲，可全程精準命中（$fps FPS）', ({ pace, fps }) => {
    const run = new Run();
    const stages = new Set<number>();
    for (let frame = 0; frame < fps * 180 && !run.ended; frame++) {
      if (run.target && run.ready && run.error <= 0) {
        stages.add(run.stage);
        expect(run.toss(run.target.item)).toBe(true);
      }
      run.advance(1 / fps, 0, pace);
    }
    expect(stages).toEqual(new Set([1, 2, 3]));
    expect(run.ended).toBe(true);
    expect(run.results).toEqual(Array(stopCount).fill('perfect'));
    expect(run.hits).toBe(stopCount);
    expect(run.perfect).toBe(stopCount);
    expect(run.bestStreak).toBe(stopCount);
    // 每戶 200 分，連擊每次多 20 分，上限 200 分。
    if (pace === -1) expect(run.score).toBe(6100);
    expect(run.canThrow).toBe(false);
    const time = run.time;
    run.advance(1, 0, 1);
    expect(run.time).toBe(time);
  });

  test('全程不投擲仍會完賽，每戶只記錄一次漏投', () => {
    const run = new Run();
    for (let i = 0; i < 60 * 60 && !run.ended; i++) run.advance(1 / 60, 0, 1);
    expect(run.ended).toBe(true);
    expect(run.results).toEqual(Array(stopCount).fill('passed'));
    expect(run.score).toBe(0);
  });
});

describe('投擲時機與結算', () => {
  test.each([
    { offset: 4, result: 'early', points: 0 },
    { offset: 2, result: 'good', points: 100 },
    { offset: 0, result: 'perfect', points: 200 },
    { offset: -2, result: 'good', points: 100 },
    { offset: -4, result: 'late', points: 0 },
  ])('相對最佳出手位置差 $offset 公尺時判為 $result', ({ offset, result, points }) => {
    const run = new Run();
    run.progress = run.stops[0].at - run.range - offset;
    expect(run.ready).toBe(points > 0);
    expect(run.toss('paper')).toBe(true);
    expect(run.toss('paper')).toBe(false);
    expect(run.score).toBe(0);
    expect(run.index).toBe(0);
    run.advance(run.airtime, 0, 0);
    expect(run.feedback).toMatchObject({ result, points });
    expect(run.score).toBe(points);
    expect(run.index).toBe(1);
  });

  test('投錯物品會中斷連擊，最高連擊與先前得分保留', () => {
    const run = new Run();
    expect(run.toss('paper')).toBe(false);
    for (const stop of run.stops.slice(0, 2)) {
      run.progress = stop.at - run.range;
      expect(run.toss('paper')).toBe(true);
      run.advance(run.airtime, 0, 0);
    }
    expect(run.results).toEqual(['perfect', 'wrong']);
    expect(run.streak).toBe(0);
    expect(run.bestStreak).toBe(1);
    expect(run.score).toBe(200);
    run.advance(1.6, 0, 0);
    expect(run.feedback).toBeNull();
  });

  test('出手速度決定射程和加分，飛行途中煞車不影響判定', () => {
    const run = new Run();
    const initialRange = run.range;
    run.speed = 10.5;
    expect(run.range).toBeGreaterThan(initialRange);
    run.progress = run.stops[0].at - run.range;
    run.toss('paper');
    expect(run.flight?.landing).toBe(run.stops[0].at);
    run.advance(run.airtime, 0, -1);
    expect(run.speed).toBeLessThan(7);
    expect(run.score).toBe(230);
  });

  test('靠近信箱時飛行時間縮短、可命中範圍擴大，持續轉向仍留在車道內', () => {
    const run = new Run();
    const initialTime = run.airtime;
    const initialWindow = run.window;
    for (let i = 0; i < 120; i++) run.advance(1 / 60, run.stops[0].side, 0);
    expect(run.airtime).toBeLessThan(initialTime);
    expect(run.window).toBeGreaterThan(initialWindow);
    expect(Math.abs(run.x)).toBeLessThan(3);
    expect(run.lateral).toBe(0);
  });

  test('最後一投飛越終點線時，等落地後才結束', () => {
    const run = new Run();
    run.index = stopCount - 1;
    run.speed = 12;
    run.progress = run.stops[run.index].at - 0.5;
    expect(run.toss(run.stops[run.index].item)).toBe(true);
    run.advance(0.4, 0, 1);
    expect(run.progress).toBeGreaterThan(finishLine);
    expect(run.ended).toBe(false);
    run.advance(0.4, 0, 1);
    expect(run.feedback?.result).toBe('late');
    expect(run.ended).toBe(true);
  });
});
test('連續配送接續同一路面位置與方向，個別計分並保留前一趟分數', () => {
  const run = new Run();
  run.progress = finishLine + 0.1;
  run.score = 500;
  run.x = 2;
  run.speed = 9;
  const next = run.nextLap();
  expect(next).toMatchObject({ lap:2, lastScore:500, score:0, x:2, speed:9, index:0 });
  expect(next.distance).toBeCloseTo(22.9);
  expect(bend(next.progress)).toBeCloseTo(bend(run.progress));
  expect(yaw(next.progress)).toBeCloseTo(yaw(run.progress));
});
