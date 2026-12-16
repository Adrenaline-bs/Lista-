'use client'
// Short chime made in the browser, so there is no audio file to load.
let ctx: AudioContext | null = null
export function unlockAudio() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
export function chime(times = 2) {
  const c = unlockAudio()
  for (let i = 0; i < times; i++) {
    const t0 = c.currentTime + i * 0.35
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(i % 2 ? 660 : 880, t0)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3)
    o.connect(g).connect(c.destination)
    o.start(t0)
    o.stop(t0 + 0.32)
  }
}
export function speak(text: string, lang: string) {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang === 'ar' ? 'ar-EG' : 'en-US'
  window.speechSynthesis.speak(u)
}
