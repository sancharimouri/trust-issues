// Sound made in code. The city tune changes key and pace with the district.
let audio: AudioContext | undefined, bus: GainNode | undefined, musicBus: GainNode | undefined
export let muted = localStorage.getItem('muted') === '1'
export function toggleMute() { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); if (bus) bus.gain.value = muted ? 0 : 1 }
/** Browsers only allow sound after a click or key press. */
export function unlock() { if (!audio) { audio = new AudioContext(); bus = audio.createGain(); bus.gain.value = muted ? 0 : 1; bus.connect(audio.destination); musicBus = audio.createGain(); musicBus.gain.value = 0.5; musicBus.connect(bus) } if (audio.state === 'suspended') void audio.resume() }
function note(from: number, to: number, length: number, type: OscillatorType, volume: number, delay = 0, out = bus) {
  if (!audio || !out) return; const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + delay
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(volume, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(v).connect(out); o.start(t); o.stop(t + length)
}
const chord = (list: number[], step: number, volume = 0.09, type: OscillatorType = 'triangle') => list.forEach((f, i) => note(f, f, 0.24, type, volume, i * step))
export const sounds = {
  step: () => note(150, 90, 0.05, 'sine', 0.035), click: () => note(620, 760, 0.05, 'triangle', 0.07), door: () => { note(220, 330, 0.16, 'triangle', 0.1); note(880, 1175, 0.3, 'sine', 0.05, 0.08) }, coin: () => { note(988, 988, 0.08, 'square', 0.035); note(1319, 1319, 0.28, 'square', 0.035, 0.08) }, spend: () => note(500, 300, 0.12, 'triangle', 0.09),
  paper: () => note(1400, 700, 0.07, 'triangle', 0.05), found: () => chord([659, 880], 0.07), good: () => chord([523, 659, 784, 1047], 0.07), bad: () => { note(300, 90, 0.7, 'sawtooth', 0.09); note(150, 45, 0.9, 'sine', 0.2) }, no: () => note(200, 160, 0.14, 'square', 0.04), eat: () => [0, 0.11, 0.22].forEach((d) => note(320, 200, 0.07, 'triangle', 0.1, d)),
  shutter: () => { note(2400, 900, 0.03, 'square', 0.05); note(1500, 500, 0.05, 'square', 0.045, 0.07) }, scan: () => chord([1175, 1568], 0.06, 0.05, 'sine'), honk: () => { note(392, 388, 0.13, 'square', 0.035); note(392, 388, 0.2, 'square', 0.035, 0.18) }, hey: () => chord([494, 659], 0.09, 0.07),
  siren: () => [0, 0.36, 0.72, 1.08].forEach((d) => { note(620, 930, 0.18, 'square', 0.04, d); note(930, 620, 0.18, 'square', 0.04, d + 0.18) }), alarm: () => chord([740, 740, 740], 0.14, 0.06, 'square'), ride: () => { note(90, 260, 1.1, 'sawtooth', 0.04); chord([523, 784], 0.12, 0.05) }, stamp: () => note(140, 60, 0.12, 'square', 0.14), midnight: () => [0, 0.5, 1].forEach((d) => note(392, 390, 0.9, 'sine', 0.09, d)),
}
const TUNES: Record<string, [root: number, beat: number, wave: OscillatorType]> = { arrival: [220, 0.34, 'triangle'], work: [246.9, 0.27, 'triangle'], market: [293.7, 0.24, 'square'], social: [329.6, 0.29, 'sine'], road: [174.6, 0.42, 'sine'], departure: [261.6, 0.36, 'triangle'], homes: [196, 0.4, 'sine'], bank: [207.7, 0.33, 'triangle'], civic: [233.1, 0.36, 'sine'], news: [277.2, 0.23, 'square'], pier: [349.2, 0.26, 'triangle'] }
const SCALE = [1, 1.125, 1.25, 1.5, 1.667, 2], BASS = [1, 0.75, 0.8333, 0.6667], LINE = [0, 3, 2, 4, 3, -1, 1, 2, 0, 3, 5, 4, 2, -1, 1, -1]
let next = 0, beat = 0
/** Call every frame. `quiet` thins the music out during close-ups. */
export function music(district: string, quiet: boolean) {
  if (!audio || !musicBus || audio.state !== 'running') return; const [root, pace, wave] = TUNES[district] ?? TUNES.arrival; if (next < audio.currentTime - 0.5) next = audio.currentTime + 0.1
  while (next < audio.currentTime + 0.25) { const d = next - audio.currentTime, bar = Math.floor(beat / 8) % 4, k = LINE[(beat + bar * 3) % 16]; if (beat % 4 === 0) note((root / 2) * BASS[bar], (root / 2) * BASS[bar], pace * 3, 'triangle', 0.09, d, musicBus); if (beat % 4 === 2 && !quiet) note(2400, 900, 0.03, 'square', 0.008, d, musicBus); if (k >= 0 && !(quiet && beat % 2)) note(root * SCALE[k] * BASS[bar] * 2, root * SCALE[k] * BASS[bar] * 2, pace * 1.7, wave, wave === 'square' ? 0.012 : 0.034, d, musicBus); next += pace; beat++ }
}
