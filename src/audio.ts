import type { Cue } from './game'

export class Sound {
  ctx?: AudioContext
  out?: GainNode
  wind?: GainNode
  music?: GainNode
  next = 0
  beat = 0
  foot = 0
  init() {
    if (!window.AudioContext) return
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    const out = (this.out = c.createGain())
    this.music = c.createGain()
    this.music.connect(out)
    out.connect(c.destination)
    this.wind = c.createGain()
    this.wind.gain.value = 0
    const buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const n = c.createBufferSource(),
      filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 780
    n.buffer = buf
    n.loop = true
    n.connect(filter).connect(this.wind).connect(out)
    n.start()
  }
  set(mute: boolean, music: boolean) {
    if (!this.ctx) return
    this.out!.gain.setTargetAtTime(mute ? 0 : 0.65, this.ctx.currentTime, 0.018)
    this.music!.gain.setTargetAtTime(music ? 1 : 0, this.ctx.currentTime, 0.12)
  }
  tone(
    freq: number,
    end: number,
    len: number,
    amp: number,
    type: OscillatorType = 'sine',
    delay = 0,
    music = false,
  ) {
    if (!this.ctx) return
    const c = this.ctx,
      t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(amp, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(music ? this.music! : this.out!)
    o.start(t)
    o.stop(t + len + 0.02)
  }
  play(event: Cue | 'click') {
    switch (event) {
      case 'click':
        this.tone(640, 1020, 0.105, 0.1)
        break
      case 'jump':
        this.tone(180, 470, 0.22, 0.16)
        break
      case 'dash':
        this.tone(330, 52, 0.35, 0.22, 'triangle')
        break
      case 'flip':
        this.tone(190, 950, 0.5, 0.17)
        this.tone(380, 1900, 0.55, 0.065)
        break
      case 'fall':
        this.tone(330, 80, 0.4, 0.1)
        break
      case 'save':
        this.tone(740, 740, 0.27, 0.08)
        this.tone(1110, 1110, 0.35, 0.04, 'sine', 0.08)
      case 'land':
        this.tone(114, 39, 0.17, 0.28, 'triangle')
        break
      case 'finish':
        ;[370, 554, 740, 932, 1108].forEach((f, i) => this.tone(f, f, 1.6, 0.15, 'sine', i * 0.114))
    }
  }
  update(speed: number, ground: boolean) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.wind!.gain.setTargetAtTime(Math.min(0.4, speed * 0.012), t, 0.1)
    if (ground && speed > 3 && t >= this.foot) {
      this.tone(95, 31, 0.094, 0.14, 'triangle')
      this.foot = t + 0.24
    }
    if (t >= this.next - 0.075) {
      if (this.next < t) this.next = t
      const i = this.beat++,
        delay = this.next - t
      const root = [138.59, 110, 164.81, 123.47][Math.floor(i / 16) % 4]
      if (i % 4 === 0) this.tone(140, 38, 0.32, 0.19, 'sine', delay, true)
      if (i % 4 === 2) this.tone(root / 2, root / 2, 0.55, 0.19, 'triangle', delay, true)
      if (i % 16 === 0)
        for (const m of [1, 1.5, 2]) this.tone(root * m, root * m, 3.4, 0.065, 'sine', delay, true)
      const note = [554, 830, 1108, 830, 659, 830, 740, 830][Math.floor(i / 2) % 8]
      if (i % 2 === 0) this.tone(note, note, 0.5, 0.032, 'triangle', delay, true)
      this.next += 0.125
    }
  }
  quiet() {
    if (this.ctx) this.wind!.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03)
  }
}
