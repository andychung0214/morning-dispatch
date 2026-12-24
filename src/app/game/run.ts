export type Parcel = 'paper' | 'milk';
export type Side = -1 | 1;
export type Outcome = 'perfect' | 'good' | 'early' | 'late' | 'wrong' | 'passed';
export interface Stop { index: number; side: Side; item: Parcel; at: number }
export interface Delivery { target: Stop; item: Parcel; start: number; x: number; landing: number; age: number; duration: number; result: Outcome; speed: number }
export interface Feedback { result: Outcome; points: number; age: number }
export const mailboxX = 4.82;
export const stopCount = 18;
export const spacing = 27;
export const lapLength = spacing * stopCount;
export const firstStop = 36;
export const finishLine = firstStop + (stopCount-1)*spacing + 4;
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
export const damp = (value: number, target: number, speed: number, dt: number) => value + (target - value) * (1 - Math.exp(-speed * dt));

export function route(random = Math.random): Stop[] {
  const sides = [1,1,-1,1,-1,1, 1,-1,-1,1,-1,1, -1,1,1,-1,1,-1] as const;
  const items: Parcel[] = ['paper','milk'];
  for (let i = 2; i < stopCount; i += 4) {
    const batch: Parcel[] = ['paper','milk','milk','paper'];
    for (let n = 3; n > 0; n--) {
      const k = Math.floor(random()*(n+1));
      [batch[k], batch[n]] = [batch[n], batch[k]];
    }
    items.push(...batch);
  }
  return sides.map((side,index) => ({index,side,item: items[index], at: firstStop + spacing*index}));
}

export class Run {
  readonly stops = route();
  progress = 0;
  speed = 6;
  lateral = 0;
  lean = 0;
  x = 0;
  index = 0;
  hits = 0;
  perfect = 0;
  streak = 0;
  bestStreak = 0;
  score = 0;
  time = 0;
  lap = 1;
  lastScore = 0;
  flight: Delivery | null = null;
  feedback: Feedback | null = null;
  readonly results: Outcome[] = [];

  get target(): Stop | undefined { return this.stops[this.index]; }
  get stage() { return Math.min(3, 1 + Math.floor(this.index / 6)); }
  get ended() { return this.progress >= finishLine && !this.flight; }
  get distance() { return (this.target?.at ?? finishLine) - this.progress; }
  get gap() { return mailboxX - this.x * (this.target?.side ?? 1); }
  // 保留自行車前進的速度。橫向距離越遠，拋物線在空中的時間越長。
  get airtime() { return 0.4 + this.gap * 0.057; }
  get range() { return this.airtime * (this.speed + (this.target?.item === 'milk' ? 6.2 : 8.6)) + 0.4; }
  get error() { return this.distance - this.range; }
  get window() { return clamp(3.7 + (mailboxX-this.gap)*0.32 - (this.stage-1)*0.32, 2.2, 4.5); }
  get ready() { return !!this.target && !this.flight && Math.abs(this.error) <= this.window; }
  get canThrow() { return !!this.target && !this.flight && this.distance <= 21 && this.distance > 0; }

  nextLap(): Run {
    const next=new Run();
    next.lap=this.lap+1;
    next.lastScore=this.score;
    next.progress=this.progress-lapLength;
    next.x=this.x;
    next.lateral=this.lateral;
    next.speed=this.speed;
    next.lean=this.lean;
    return next;
  }

  toss(item: Parcel) {
    const target = this.target;
    if (!target || !this.canThrow) return false;
    const result: Outcome = item !== target.item ? 'wrong'
      : this.error > this.window ? 'early' : this.error < -this.window ? 'late'
      : Math.abs(this.error) <= this.window * 0.34 ? 'perfect' : 'good';
    const hit = result === 'perfect' || result === 'good';
    // 投進有效範圍時，最後一小段弧線輔助對準箱口。
    const landing = hit ? target.at : result === 'wrong' ? target.at-1.4 : this.progress+this.range;
    this.flight = {target,item,start:this.progress,x:this.x,landing,age:0,duration:this.airtime,result,speed:this.speed};
    return true;
  }

  private settle(result: Outcome) {
    let points = 0;
    if (result === 'perfect' || result === 'good') {
      this.hits++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (result === 'perfect') this.perfect++;
      const bonus = Math.max(0,Math.floor((this.flight?.speed ?? 0) + 1e-6 - 7)) * 10;
      points = (result === 'perfect' ? 200 : 100) + Math.min(10,this.streak - 1)*20 + bonus;
      this.score += points;
    } else this.streak = 0;
    this.results.push(result);
    this.feedback = { result, points, age:0 };
    this.flight = null;
    this.index++;
  }

  advance(dt:number, steer:number, pace:number) {
    if (this.ended) return;
    this.time += dt;
    const cruise = 6.4 + 1.55*(this.stage-1);
    this.speed = damp(this.speed, pace > 0 ? 12 : pace < 0 ? 3.4 : cruise, 2.8, dt);
    this.lateral = damp(this.lateral, steer * (3.4 + this.speed*0.13), 6.5, dt);
    this.x = clamp(this.x + this.lateral*dt, -2.87, 2.87);
    if (Math.abs(this.x) >= 2.87 && this.x*this.lateral > 0) this.lateral = 0;
    this.lean = damp(this.lean, this.lateral/5, 7.5, dt);
    this.progress += this.speed*dt;
    if (this.feedback && (this.feedback.age += dt) > 1.52) this.feedback = null;
    if (this.flight) {
      this.flight.age += dt;
      if (this.flight.age >= this.flight.duration) this.settle(this.flight.result);
    } else if (this.target && this.distance <= 0) this.settle('passed');
  }
}
