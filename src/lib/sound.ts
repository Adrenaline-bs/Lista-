'use client'
// Sounds are generated in the browser (no audio files). A looping <audio> element is used for
// the alarm because, unlike timers, it keeps playing when the phone screen changes app.

type Tone = [freq: number, ms: number]

function wav(tones: Tone[], volume = 0.9) {
  const rate = 22050
  const samples = tones.reduce((s, [, ms]) => s + Math.round((rate * ms) / 1000), 0)
  const buf = new ArrayBuffer(44 + samples * 2)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); v.setUint32(4, 36 + samples * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, samples * 2, true)
  let o = 44
  for (const [f, ms] of tones) {
    const n = Math.round((rate * ms) / 1000)
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / 200, (n - i) / 400) // soft edges, no clicks
      const s = f ? Math.sin((2 * Math.PI * f * i) / rate) * env * volume : 0
      v.setInt16(o, s * 32767, true)
      o += 2
    }
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

let alarmEl: HTMLAudioElement | null = null
let dingEl: HTMLAudioElement | null = null
let unlocked = false

function els() {
  // alarm: three rising beeps then a short pause, looped
  alarmEl ??= Object.assign(new Audio(wav([[880, 180], [0, 70], [988, 180], [0, 70], [1175, 260], [0, 700]])), { loop: true })
  dingEl ??= new Audio(wav([[1047, 160], [0, 60], [784, 160], [0, 60], [1047, 320]]))
  return { alarm: alarmEl, ding: dingEl }
}

/** Must run inside a tap: browsers only allow sound after the user touches the page. */
export async function unlockAudio() {
  const { alarm, ding } = els()
  for (const el of [alarm, ding]) {
    el.muted = true
    try {
      await el.play()
      el.pause()
      el.currentTime = 0
      unlocked = true
    } catch {
      /* still locked */
    }
    el.muted = false
  }
  return unlocked
}

export const isAudioUnlocked = () => unlocked

export function startAlarm() {
  const { alarm } = els()
  if (alarm.paused) void alarm.play().catch(() => (unlocked = false))
}
export function stopAlarm() {
  if (alarmEl && !alarmEl.paused) {
    alarmEl.pause()
    alarmEl.currentTime = 0
  }
}
export function ding() {
  const { ding } = els()
  ding.currentTime = 0
  void ding.play().catch(() => (unlocked = false))
}

export function speak(text: string, lang: string) {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang === 'ar' ? 'ar-EG' : 'en-US'
  window.speechSynthesis.speak(u)
}

export async function askNotifications() {
  if ('Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch {
      /* ignore */
    }
  }
}

/** System notification (works on Android too, through the service worker). */
export async function notify(title: string, body: string, tag: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const opts = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', renotify: true, requireInteraction: true, vibrate: [300, 100, 300], data: { url: location.pathname } } as NotificationOptions
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return void (await reg.showNotification(title, opts))
    new Notification(title, opts)
  } catch {
    /* ignore */
  }
}
