import './style.css'
import { Run, courses, STEP, clock, exitType, takeoff, type Action, type Cue } from './game'
import { World } from './world'
import { Sound } from './audio'

const el = (id: string) => document.getElementById(id)!
const canvas = el('world') as HTMLCanvasElement,
  panel = el('panel') as HTMLDialogElement
const touch = matchMedia('(pointer:coarse)').matches
const sounds = new Sound()
const options = {
  mute: false,
  music: true,
  reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
  sensitivity: 5,
  fov: 73,
  quality: 'Medium',
  course: 0,
  best: [0, 0, 0],
}
try {
  Object.assign(options, JSON.parse(localStorage.getItem('gravity-break-v1') || '{}'))
} catch {}
function save() {
  try {
    localStorage.setItem('gravity-break-v1', JSON.stringify(options))
  } catch {}
  sounds.set(options.mute, options.music)
  document.documentElement.classList.toggle('still', options.reduced)
  icon('volume', options.mute ? 'muted' : 'sound', options.mute ? 'Unmute audio' : 'Mute audio')
}
function icon(id: string, name: string, title: string) {
  el(id)
    .querySelector('use')!
    .setAttribute('href', '#' + name)
  el(id).title = title
  el(id).setAttribute('aria-label', title)
}
function select(index: number) {
  options.course = (index + courses.length) % courses.length
  el('num').textContent = '0' + (options.course + 1)
  el('track').textContent = courses[options.course].name
  el('level')
    .querySelectorAll('i')
    .forEach((i, n) => i.classList.toggle('on', n <= options.course))
  el('level').ariaLabel = ['Easy', 'Medium', 'Hard'][options.course]
  save()
}
select(options.course)
el('prev').onclick = () => select(options.course - 1)
el('next').onclick = () => select(options.course + 1)
el('volume').onclick = () => {
  options.mute = !options.mute
  save()
}
if (!document.fullscreenEnabled) el('full').hidden = true
el('full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.onfullscreenchange = () =>
  icon(
    'full',
    document.fullscreenElement ? 'shrink' : 'expand',
    document.fullscreenElement ? 'Exit full screen' : 'Full screen',
  )
document.addEventListener(
  'click',
  (e) => {
    if ((e.target as HTMLElement).closest('button')) {
      sounds.init()
      sounds.set(options.mute, options.music)
      sounds.play('click')
    }
  },
  true,
)
for (let i = 0; i < 14; i++) {
  const leaf = document.createElement('i')
  leaf.style.cssText =
    'width:' +
    (8 + i) +
    'px;height:' +
    (4 + i / 2) +
    'px;top:' +
    (15 + ((i * 37) % 95)) +
    '%;animation-duration:' +
    (8 + (i % 6)) +
    's;animation-delay:-' +
    i * 2.32 +
    's'
  el('leaves').append(leaf)
}

let state: 'menu' | 'play' | 'pause' | 'end' = 'menu'
let world: World,
  run: Run,
  last = 0,
  bank = 0,
  toastUntil = 0
const keys = new Set<string>(),
  actions = new Set<Action>()
let moveX = 0,
  moveY = 0
function resetInputs() {
  keys.clear()
  actions.clear()
  moveX = moveY = 0
  knob.style.transform = ''
}
function modal(title: string, html: string, closable = true) {
  el('sheet').innerHTML =
    '<h2>' +
    title +
    '</h2>' +
    (closable
      ? '<button id="close" class="icon" aria-label="Close"><svg><use href="#cross"/></svg></button>'
      : '') +
    html
  if (closable) el('close').onclick = back
  if (!panel.open) panel.showModal()
}
function back() {
  if (state === 'pause') pauseMenu()
  else panel.close()
}
panel.oncancel = (e) => {
  e.preventDefault()
  if (el('close')) back()
  else if (state === 'pause') play()
  else if (state === 'end') home()
}
panel.onclick = (e) => {
  if (e.target === panel && el('close')) back()
}
function row(label: string, value: string) {
  return '<div class="row">' + label + '<b>' + value + '</b></div>'
}
function primary(label: string) {
  return '<button id="go" class="primary"><b>' + label + '</b></button>'
}
function secondary(id: string, label: string) {
  return '<button id="' + id + '">' + label + '</button>'
}
function settings() {
  modal(
    'Settings',
    `
    <label class="row">Master audio<input type="checkbox" id="fx" ${options.mute ? '' : 'checked'}></label>
    <label class="row">Music<input type="checkbox" id="music" ${options.music ? 'checked' : ''}></label>
    <label class="row">Reduced motion<input type="checkbox" id="reduced" ${options.reduced ? 'checked' : ''}></label>
    <label class="row">Look sensitivity<input id="sensitivity" type="range" min="1" max="12" value="${options.sensitivity}"></label>
    <label class="row">Field of view <output id="degrees">${options.fov}°</output><input id="fov" type="range" min="55" max="95" value="${options.fov}"></label>
    <label class="row">Graphics<select id="quality"><option>Low</option><option>Medium</option><option>High</option></select></label>
    ${primary('Done')}`,
  )
  ;(el('quality') as HTMLSelectElement).value = options.quality
  el('sheet').oninput = () => {
    const input = (id: string) => el(id) as HTMLInputElement
    options.mute = !input('fx').checked
    options.music = input('music').checked
    options.reduced = input('reduced').checked
    options.sensitivity = +input('sensitivity').value
    options.fov = +input('fov').value
    el('degrees').innerText = options.fov + '°'
    if (input('quality').value !== options.quality) {
      options.quality = input('quality').value
      world?.resize(options.quality)
    }
    save()
  }
  el('go').onclick = back
}
el('options').onclick = settings
function controls() {
  modal(
    'Controls',
    (touch
      ? row('Move', 'Left pad') + row('Look', 'Swipe sky') + row('Abilities', 'Jump / Dash / Flip')
      : row('Move', 'W A S D') +
        row('Look', 'Mouse / arrows') +
        row('Jump', 'Space') +
        row('Air dash', 'Shift') +
        row('Flip gravity', 'E / Right click') +
        row('Retry from start', 'R') +
        row('Pause', 'Esc / P')) +
      '<p>Jump from the orange arrows. At long gaps, jump and dash together. Flip on the blue arrows to land on the overhead path.</p>' +
      primary('Got it'),
  )
  el('go').onclick = back
}
el('help').onclick = controls
el('scores').onclick = () => {
  modal(
    'Records',
    courses
      .map((c, i) =>
        row('0' + (i + 1) + '  /  ' + c.name, options.best[i] ? clock(options.best[i]) : '—'),
      )
      .join('') +
      '<p>Your fastest finishes on this device. The clock keeps running through falls.</p>' +
      primary('Done'),
  )
  el('go').onclick = back
}

function home() {
  state = 'menu'
  panel.close()
  document.exitPointerLock?.()
  el('menu').hidden = false
  el('hud').hidden = canvas.hidden = true
  sounds.quiet()
  resetInputs()
}
function pauseMenu() {
  modal(
    'Paused',
    primary('Resume') +
      secondary('retry', 'Restart run') +
      secondary('how', 'Controls') +
      secondary('prefs', 'Settings') +
      secondary('quit', 'Main menu'),
    false,
  )
  el('go').onclick = play
  el('retry').onclick = start
  el('how').onclick = controls
  el('prefs').onclick = settings
  el('quit').onclick = home
}
function pause() {
  if (state !== 'play') return
  state = 'pause'
  resetInputs()
  sounds.quiet()
  document.exitPointerLock?.()
  pauseMenu()
}
el('freeze').onclick = pause
function play() {
  state = 'play'
  panel.close()
  last = performance.now()
  bank = 0
  if (!touch) canvas.requestPointerLock?.()?.catch(() => {})
}
function start() {
  try {
    world ??= new World(canvas)
    world.resize(options.quality)
    world.start(courses[options.course])
  } catch (err) {
    console.error(err)
    home()
    modal(
      '3D unavailable',
      '<p>Gravity Break needs WebGL 2. Enable graphics acceleration in your browser and try again.</p>',
    )
    return
  }
  run = new Run(courses[options.course], cue)
  el('menu').hidden = true
  canvas.hidden = el('hud').hidden = false
  el('where').textContent = '0' + (options.course + 1) + ' / ' + run.track.name
  toastUntil = 0
  resetInputs()
  play()
}
el('start').onclick = start
function finish() {
  state = 'end'
  resetInputs()
  sounds.quiet()
  document.exitPointerLock?.()
  const i = options.course,
    old = options.best[i],
    record = !old || run.elapsed < old
  if (record) {
    options.best[i] = run.elapsed
    save()
  }
  modal(
    record ? 'Personal best' : 'Run complete',
    '<div class="result">' +
      clock(run.elapsed) +
      '</div><p>' +
      run.track.name +
      '  /  ' +
      Math.round(run.track.finish) +
      ' m</p>' +
      row('Falls', String(run.falls)) +
      row('Previous best', old ? clock(old) : '—') +
      primary('Run again') +
      secondary('another', 'Next course') +
      secondary('quit', 'Main menu'),
    false,
  )
  el('go').onclick = start
  el('quit').onclick = home
  el('another').onclick = () => {
    select(i + 1)
    start()
  }
}
function cue(event: Cue) {
  sounds.play(event)
  if (event === 'save' || event === 'land') world.land = 0.17
  if (event === 'fall' || event === 'flip') {
    toastUntil = performance.now() + (event === 'fall' ? 750 : 500)
    el('toast').innerText = event === 'fall' ? 'Checkpoint restored' : 'Gravity flipped'
    if (event === 'fall') world.roll = run.up === 1 ? 0 : Math.PI
  }
}
function look(dx: number, dy: number) {
  if (state !== 'play') return
  const scale = options.sensitivity * 0.00039
  run.yaw += dx * scale * run.up
  run.pitch = Math.max(-1.35, Math.min(1.35, run.pitch - dy * scale))
}
const bindings: Record<string, Action> = {
  Space: 'jump',
  KeyE: 'flip',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
}
document.onkeydown = (e) => {
  const key = e.code
  if (state === 'menu' && !panel.open) {
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      select(options.course + (key === 'ArrowLeft' ? -1 : 1))
      e.preventDefault()
    }
    if (key === 'Enter' && document.activeElement === document.body) el('start').click()
    return
  }
  if (state !== 'play' || e.repeat) return
  if (key === 'KeyP' || key === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (key === 'KeyR') {
    start()
    return
  }
  if (bindings[key]) {
    actions.add(bindings[key])
    e.preventDefault()
  }
  keys.add(key)
}
document.onkeyup = (e) => keys.delete(e.code)
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && !touch) pause()
}
document.onmousemove = (e) => {
  if (document.pointerLockElement === canvas) look(e.movementX, e.movementY)
}
el('hud').oncontextmenu = (e) => e.preventDefault()
canvas.oncontextmenu = (e) => e.preventDefault()
document.onmousedown = (e) => {
  if (state === 'play' && e.button === 2) actions.add('flip')
}
const stick = el('stick'),
  knob = stick.firstElementChild as HTMLElement
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  move(e)
}
function move(e: PointerEvent) {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const b = stick.getBoundingClientRect()
  moveX = Math.min(1, Math.max(-1, (e.clientX - b.left - b.width / 2) / 31))
  moveY = Math.min(1, Math.max(-1, (b.top + b.height / 2 - e.clientY) / 31))
  knob.style.transform = 'translate(' + moveX * 27 + 'px,' + -moveY * 27 + 'px)'
}
stick.onpointermove = move
stick.onlostpointercapture = () => {
  moveX = moveY = 0
  knob.style.transform = ''
}
document
  .querySelectorAll<HTMLElement>('[data-action]')
  .forEach((button) => (button.onpointerdown = () => actions.add(button.dataset.action as Action)))
const hud = el('hud')
hud.onpointerdown = (e) => {
  if (e.target === hud && !document.pointerLockElement) hud.setPointerCapture(e.pointerId)
}
hud.onpointermove = (e) => {
  if (hud.hasPointerCapture(e.pointerId)) look(e.movementX * 2, e.movementY * 2)
}
window.onresize = () => world?.resize(options.quality)

function key(code: string) {
  return Number(keys.has(code))
}
function hint() {
  if (!run.started) return touch ? 'Push the left pad forward' : '<kbd>W A S D</kbd> Move to start'
  if (!run.ground || run.remaining > 8.5) return ''
  const type = exitType(run.track, run.checkpoint)
  if (type !== 'finish' && run.remaining > takeoff(run.track, run.checkpoint)) {
    return { jump: 'Jump ahead', dash: 'Long jump ahead', flip: 'Flip ahead' }[type]
  }
  const binding = { flip: 'E', jump: 'Space', dash: 'Space + Shift', finish: '' }[type]
  const desc = { flip: 'Flip gravity', jump: 'Jump', dash: 'Jump + dash', finish: 'Finish' }[type]
  return (binding && !touch ? '<kbd>' + binding + '</kbd> ' : '') + desc
}
function updateHUD(now: number) {
  el('hint').classList.toggle(
    'ready',
    run.started && run.ground && run.remaining <= takeoff(run.track, run.checkpoint),
  )
  el('time').textContent = clock(run.elapsed)
  el('speed').textContent = Math.round(run.speed * 3.6) + ' km/h'
  el('ability').textContent = run.cooldown ? 'Dash  ' + run.cooldown.toFixed(1) + 's' : 'Dash ready'
  const prompt = hint()
  if (prompt !== el('hint').innerHTML) el('hint').innerHTML = prompt
  if (now > toastUntil) el('toast').textContent = ''
  ;(el('progress').firstElementChild as HTMLElement).style.transform =
    'scaleX(' + Math.max(0, Math.min(1, run.s / run.track.finish)) + ')'
}
function frame(now: number) {
  requestAnimationFrame(frame)
  if (state !== 'play') return
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  bank += dt
  while (bank >= STEP && !run.done) {
    run.yaw += (key('ArrowRight') - key('ArrowLeft')) * STEP * 1.95 * run.up
    run.pitch = Math.max(
      -1.35,
      Math.min(1.35, run.pitch + (key('ArrowUp') - key('ArrowDown')) * STEP * 1.5),
    )
    run.tick(key('KeyW') - key('KeyS') + moveY, key('KeyD') - key('KeyA') + moveX, actions)
    actions.clear()
    bank -= STEP
  }
  sounds.update(run.speed, run.ground)
  world.draw(run, dt, now * 0.001, options.reduced, options.fov)
  updateHUD(now)
  if (run.done) finish()
}
requestAnimationFrame(frame)
