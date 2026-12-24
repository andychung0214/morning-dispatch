const levels = { ride: 0.23, throw: 0.42, hit: 0.56, miss: 0.55 };
type Clip = keyof typeof levels;

export class RideAudio {
  private enabled = true;
  private context?: AudioContext;
  private readonly buffers = new Map<Clip, AudioBuffer>();
  private readonly active = new Set<AudioBufferSourceNode>();
  private rolling?: AudioBufferSourceNode;

  setEnabled(value: boolean): void {
    this.enabled = value;
    if (value) this.unlock();
    else this.pause();
  }

  // 在點擊事件中啟用，避免瀏覽器封鎖自動播放。
  unlock(): void {
    if (!this.enabled || typeof AudioContext === 'undefined') return;
    try {
      if (!this.context || this.context.state === 'closed') {
        this.context = new AudioContext();
        for (const name of Object.keys(levels) as Clip[]) {
          void this.load(this.context, name);
        }
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => {});
    } catch {
      // 裝置無法建立音訊環境時仍可遊玩。
    }
  }

  ride(speed: number): void {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    this.rolling ??= this.play('ride');
    if (!this.rolling) return;
    const rate = Math.min(1.32, Math.max(0.72, 0.63 + speed * 0.055));
    this.rolling.playbackRate.setTargetAtTime(rate, this.context.currentTime, 0.12);
  }

  effect(name: Exclude<Clip, 'ride'>): void {
    this.play(name);
  }

  pause(): void {
    for (const source of this.active) source.stop();
    this.active.clear();
    this.rolling = undefined;
  }

  destroy(): void {
    this.pause();
    this.buffers.clear();
    void this.context?.close().catch(() => {});
    this.context = undefined;
  }

  private async load(context: AudioContext, name: Clip): Promise<void> {
    try {
      const response = await fetch(`audio/${name}.wav`);
      if (!response.ok) return;
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (this.context === context) this.buffers.set(name, buffer);
    } catch {
      // 個別音效載入失敗時，其餘音效仍能播放。
    }
  }

  private play(name: Clip): AudioBufferSourceNode | undefined {
    const context = this.context;
    const buffer = this.buffers.get(name);
    if (!this.enabled || context?.state !== 'running' || !buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = name === 'ride';
    const gain = context.createGain();
    gain.gain.value = levels[name];
    source.connect(gain).connect(context.destination);
    source.onended = () => this.active.delete(source);
    this.active.add(source);
    source.start();
    return source;
  }
}
