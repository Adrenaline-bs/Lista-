'use client'
import { pushKey, removePush, savePush } from '@/app/(app)/actions'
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
  // start both right away (inside the tap), iPhone forgets the tap after the first await
  const tries = [alarm, ding].map((el) => {
    el.muted = true
    return el.play().then(() => {
      el.pause()
      el.currentTime = 0
    })
  })
  const res = await Promise.allSettled(tries)
  for (const el of [alarm, ding]) el.muted = false
  unlocked = res.some((r) => r.status === 'fulfilled')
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

export function askNotifications(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return Promise.resolve('unsupported')
  if (Notification.permission !== 'default') return Promise.resolve(Notification.permission)
  return Notification.requestPermission().catch(() => 'denied' as const)
}

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

/** Registers this phone for push, so alerts arrive even when the app is closed. */
export async function subscribePush(kind: 'kitchen' | 'employee') {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return false
    const key = await pushKey()
    if (!key) return false
    const reg = await navigator.serviceWorker.ready
    let sub = await reg.pushManager.getSubscription()
    if (sub) {
      // the server key changed: start over
      const old = sub.options.applicationServerKey
      if (old && btoa(String.fromCharCode(...new Uint8Array(old))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== key) {
        await sub.unsubscribe()
        sub = null
      }
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) })
    const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
    const r = await savePush({ kind, endpoint: j.endpoint, keys: j.keys })
    return r.ok
  } catch {
    return false
  }
}

/** On logout: stop alerts on this phone. */
export async function unsubscribePush() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (sub) {
      await removePush(sub.endpoint)
      await sub.unsubscribe()
    }
  } catch {
    /* ignore */
  }
}

/** Notification from the open page; skipped when push already covers this phone. */
export async function notify(title: string, body: string, tag: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const opts = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', renotify: true, requireInteraction: true, vibrate: [300, 100, 300], data: { url: location.pathname } } as NotificationOptions
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) {
      if (await reg.pushManager?.getSubscription()) return
      return void (await reg.showNotification(title, opts))
    }
    new Notification(title, opts)
  } catch {
    /* ignore */
  }
}
