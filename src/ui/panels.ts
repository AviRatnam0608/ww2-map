import { SIDE, type Side } from '../sides'
import { STEPS, type Mark, type Photo } from '../story/steps'
import { MEN_PER_FIGURE } from '../three/layer'

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e
}

const viewer = el('dialog', { className: 'viewer' })
viewer.addEventListener('click', () => viewer.close())
function view(...kids: Node[]) {
  viewer.replaceChildren(...kids, el('button', { type: 'button', autofocus: true }, 'Close'))
  if (!viewer.isConnected) document.body.append(viewer)
  viewer.showModal()
}
const picture = (p: Photo, small = false) => el('img', { src: small ? `photos/small/${p.file}.webp` : `photos/${p.file}.jpg`, alt: p.alt, width: p.size[0], height: p.size[1], loading: 'lazy' })
const enlarged = (p: Photo) => el('figure', {}, picture(p), el('figcaption', {}, `${p.caption} `,
  el('a', { href: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.page)}`, target: '_blank', rel: 'noopener' }, p.credit)))
/** A dot on the map that opens the memorial's story. */
export function markButton(m: Mark) {
  const b = el('button', { type: 'button', className: 'mark', title: m.name, ariaLabel: `Memorial: ${m.name}` })
  b.addEventListener('click', () => view(el('h2', {}, m.name), el('p', {}, m.text), m.photo ? enlarged(m.photo) : el('p', { className: 'sources' }, 'We have no freely licensed photo of this marker.')))
  return b
}
function figure(p: Photo) {
  const small = picture(p, true); if (p.focus) small.style.objectPosition = p.focus
  const open = el('button', { type: 'button', title: 'Enlarge photo' }, small)
  open.addEventListener('click', () => view(enlarged(p)))
  return el('figure', {}, open, el('figcaption', {}, p.caption))
}

export function drawStory(root: HTMLElement) {
  return STEPS.map((s, i) => {
    const src = el('p', { className: 'sources' }, 'Sources: ')
    s.sources.forEach((x, k) => src.append(k ? '; ' : '', x.url ? el('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.label) : x.label))
    const card = el('section', { className: 'step' }, el('article', {},
      ...(i === 0 ? [el('h1', {}, 'Europe at War, 1939–41')] : []),
      el('p', { className: 'date' }, s.date), el('h2', {}, s.title),
      ...(s.photos?.length ? [el('div', { className: 'photos' }, figure(s.photos[0]))] : []), ...s.body.map((t) => el('p', {}, t)),
      ...(s.photos?.[1] ? [el('div', { className: 'photos more' }, ...s.photos.slice(1).map(figure))] : []),
      ...(s.also ? [el('h3', {}, 'Also around this time'), el('dl', {}, ...s.also.flatMap(([when, what]) => [el('dt', {}, when), el('dd', {}, what)]))] : []),
      ...(i === 0 ? [el('p', { className: 'hint' }, 'Scroll to follow the story. Drag, pinch or Ctrl/⌘ + scroll to explore the map.')] : []), src))
    root.append(card)
    return card
  })
}

const DAY = 86_400_000
const day = (d: string) => Date.parse(d + ' UTC') / DAY
interface Stop { b: HTMLButtonElement; first: number; last: number }
interface Year { name: string; tab: HTMLButtonElement; view: HTMLElement; track: HTMLElement; done: HTMLElement; stops: Stop[] }
let years: Year[] = []

const ROW = 28 // height of one year on the wheel, as in style.css
let turnTo = (_: number) => {}
/** A wheel of years, like a phone's time picker: swipe, scroll, drag, click or use the arrow keys. */
function yearWheel(tabs: HTMLButtonElement[], pick: (k: number) => void) {
  const wheel = el('div', { className: 'wheel', tabIndex: 0, role: 'listbox', ariaLabel: 'Year' }, ...tabs)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let chosen = 0, byHand = false, held = false, timer = 0, pushed = 0, lastTurn = 0
  let drag: { y: number; top: number; moved: boolean } | null = null
  const near = () => Math.max(0, Math.min(tabs.length - 1, Math.round(wheel.scrollTop / ROW)))
  const roll = (k: number) => wheel.scrollTo({ top: k * ROW, behavior: calm.matches ? 'instant' : 'smooth' })
  const paint = () => tabs.forEach((t, k) => {
    const d = Math.max(-2, Math.min(2, k - wheel.scrollTop / ROW))
    t.style.transform = `perspective(220px) rotateX(${d * -42}deg) scale(${1 - Math.abs(d) * 0.1})`
    t.classList.toggle('on', k === near())
  })
  // Only a turn made by the reader changes the date; the wheel also turns by itself to follow the story.
  const settle = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (held || drag) return
      wheel.classList.remove('drag')
      if (byHand && near() !== chosen) pick(near())
      byHand = false
    }, 160)
  }
  const step = (by: number) => {
    const k = Math.max(0, Math.min(tabs.length - 1, chosen + by))
    if (k !== chosen) pick(k)
  }
  wheel.addEventListener('scroll', () => { paint(); settle() }, { passive: true })
  wheel.addEventListener('touchstart', () => { byHand = held = true }, { passive: true })
  for (const ev of ['touchend', 'touchcancel'] as const) wheel.addEventListener(ev, () => { held = false; settle() }, { passive: true })
  // One notch of a mouse wheel is taller than several years, so count turns instead of pixels.
  wheel.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    if (e.timeStamp - lastTurn < 220) return
    if (pushed * e.deltaY < 0) pushed = 0
    pushed += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
    if (Math.abs(pushed) >= 24) { step(Math.sign(pushed)); pushed = 0; lastTurn = e.timeStamp }
  }, { passive: false })
  wheel.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) drag = { y: e.clientY, top: wheel.scrollTop, moved: false } })
  addEventListener('pointermove', (e) => {
    if (!drag || (!drag.moved && Math.abs(e.clientY - drag.y) < 4)) return
    drag.moved = byHand = true; wheel.classList.add('drag')
    wheel.scrollTop = drag.top + drag.y - e.clientY
  })
  for (const ev of ['pointerup', 'pointercancel'] as const) addEventListener(ev, () => {
    if (drag?.moved) { addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true }); setTimeout(() => dispatchEvent(new Event('click'))); roll(near()); settle() }
    drag = null
  })
  wheel.addEventListener('keydown', (e) => {
    const k = { ArrowDown: chosen + 1, ArrowUp: chosen - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (k === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault(); step(k - chosen)
  })
  tabs.forEach((t, k) => t.addEventListener('click', () => pick(k)))
  turnTo = (k) => {
    wheel.setAttribute('aria-activedescendant', tabs[k].id)
    tabs.forEach((t, n) => t.setAttribute('aria-selected', String(n === k)))
    if (k !== chosen) { chosen = k; byHand = false; roll(k) }
  }
  paint()
  return el('div', { className: 'years' }, wheel)
}

/** One line per year, spaced by real days. Each covers the months that have events, so it grows as steps are added. */
export function drawTimeline(root: HTMLElement, go: (i: number) => void) {
  const names = [...new Set(STEPS.map((s) => s.date.split(' ')[2]))]
  years = names.map((name) => {
    const own = STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.date.endsWith(name))
    const first = new Date(own[0].s.date + ' UTC'), dates = [...new Set(own.map(({ s }) => day(s.date)))]
    const month1 = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1) / DAY, start = month1 - 2
    const width = Math.max(820, new Set(own.map(({ s }) => s.date + (s.button ?? ''))).size * 56) // room for every date
    let end = dates.at(-1)! + 8
    for (; end < dates.at(-1)! + 60; end++) { // and for the last ones, nudged along when they crowd together
      if (dates.reduce((x, d) => Math.max(((d + 0.5 - start) / (end - start)) * width, x + 35), 0) + 24 <= width) break
    }
    const span = end - start
    const stops: Stop[] = [], track = el('div', { className: 'track' }), done = el('i', { className: 'done' })
    track.style.setProperty('--days', String(span))
    track.append(el('i', { className: 'line' }), done)
    for (let m = new Date(month1 * DAY); +m / DAY < end && m.getUTCFullYear() === first.getUTCFullYear(); m.setUTCMonth(m.getUTCMonth() + 1)) {
      const label = el('span', { className: 'month' }, m.toLocaleString('en', { month: 'long', timeZone: 'UTC' }))
      label.style.left = `${((+m / DAY - start) / span) * 100}%`; track.append(label)
    }
    for (const { s, i } of own) {
      const prev = stops.at(-1)
      if (!s.button && prev && STEPS[prev.first].date === s.date) { prev.last = i; continue }
      const b = el('button', { type: 'button', title: `${s.date}: ${s.title}`, className: s.button ? 'place' : 'day' }, s.button ?? s.date.split(' ')[0])
      b.setAttribute('aria-label', b.title)
      b.dataset.x = String((day(s.date) + 0.5 - start) / span)
      b.addEventListener('click', () => go(i)); track.append(b)
      stops.push({ b, first: i, last: i })
    }
    track.style.minWidth = `${width}px`
    const tab = el('button', { type: 'button', id: `year-${name}`, role: 'option', tabIndex: -1 }, name)
    const view = el('div', { className: 'scroller', hidden: true }, track); root.append(view)
    const y = { name, tab, view, track, done, stops }
    new ResizeObserver(() => spread(y)).observe(track)
    return y
  })
  root.prepend(yearWheel(years.map((y) => y.tab), (k) => go(years[k].stops[0].first)))
}
/** Days sit at their true place on the line, nudged right only where two would overlap. */
function spread({ track, stops, done }: Year) {
  let last = -Infinity
  const w = track.clientWidth, days = new Map<string, number>()
  if (!w) return
  for (const { b } of stops) {
    const true_x = Number(b.dataset.x) * w
    const x = b.className === 'day' ? Math.max(true_x, last + 35) : days.get(b.dataset.x!) ?? true_x
    if (b.className === 'day') { last = x; days.set(b.dataset.x!, x) }
    b.style.left = `${x}px`
  }
  const now = stops.find(({ b }) => b.hasAttribute('aria-current'))
  if (now) done.style.width = now.b.style.left
}
export function markDate(i: number) {
  turnTo(years.findIndex((y) => STEPS[i].date.endsWith(y.name)))
  for (const y of years) {
    const here = STEPS[i].date.endsWith(y.name)
    y.view.hidden = !here
    for (const { b, first, last } of y.stops) b.toggleAttribute('aria-current', i >= first && i <= last)
    if (!here) continue
    spread(y)
    const now = y.stops.find(({ b }) => b.hasAttribute('aria-current'))
    if (now) y.view.scrollTo({ left: now.b.offsetLeft - y.view.clientWidth / 2 })
  }
}

export function drawLegend(root: HTMLElement, open: boolean) {
  const row = (cls: string, text: string, color = '') => {
    const i = el('i', { className: cls }); if (color) i.style.setProperty('--c', color)
    return el('li', {}, i, text)
  }
  root.append(el('details', { open }, el('summary', {}, 'Map key'), el('ul', {},
    ...(Object.keys(SIDE) as Side[]).map((s) => row('swatch', SIDE[s].label, SIDE[s].color)),
    row('swatch occupied', 'Occupied land', SIDE.axis.color),
    row('front', 'Front line (estimated)'),
    row('arrow', 'Direction of attack'),
    row('man', `1 figure = ${MEN_PER_FIGURE.toLocaleString('en')} troops, estimated`)),
  ))
}
