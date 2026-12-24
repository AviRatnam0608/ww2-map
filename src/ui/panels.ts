import { SIDE, type Side } from '../sides'
import { STEPS, type Photo } from '../story/steps'
import { MEN_PER_FIGURE } from '../three/layer'

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) {
  const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e
}

const viewer = el('dialog', { className: 'viewer' })
viewer.addEventListener('click', () => viewer.close())
function figure(p: Photo) {
  const img = () => el('img', { src: `photos/${p.file}.jpg`, alt: p.alt, width: p.size[0], height: p.size[1], loading: 'lazy' })
  const small = img(); if (p.focus) small.style.objectPosition = p.focus
  const open = el('button', { type: 'button', title: 'Enlarge photo' }, small)
  open.addEventListener('click', () => {
    const link = el('a', { href: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.page)}`, target: '_blank', rel: 'noopener' }, p.credit)
    viewer.replaceChildren(el('figure', {}, img(), el('figcaption', {}, `${p.caption} `, link)), el('button', { type: 'button' }, 'Close'))
    if (!viewer.isConnected) document.body.append(viewer)
    viewer.showModal()
  })
  return el('figure', {}, open, el('figcaption', {}, p.caption))
}

export function drawStory(root: HTMLElement) {
  return STEPS.map((s, i) => {
    const src = el('p', { className: 'sources' }, 'Sources: ')
    s.sources.forEach((x, k) => src.append(k ? '; ' : '', x.url ? el('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.label) : x.label))
    const card = el('section', { className: 'step' }, el('article', {},
      ...(i === 0 ? [el('h1', {}, 'Europe at War, 1939–40')] : []),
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

/** One line per year, spaced by real days. Each covers the months that have events, so it grows as steps are added. */
export function drawTimeline(root: HTMLElement, go: (i: number) => void) {
  const tabs = el('div', { className: 'years' }); root.append(tabs)
  const names = [...new Set(STEPS.map((s) => s.date.split(' ')[2]))]
  years = names.map((name) => {
    const own = STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.date.endsWith(name))
    const first = new Date(own[0].s.date + ' UTC'), end = day(own.at(-1)!.s.date) + 8
    const month1 = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1) / DAY, start = month1 - 2, span = end - start
    const stops: Stop[] = [], track = el('div', { className: 'track' }), done = el('i', { className: 'done' })
    track.style.setProperty('--days', String(span))
    track.append(el('i', { className: 'line' }), done)
    for (let m = new Date(month1 * DAY); +m / DAY < end; m.setUTCMonth(m.getUTCMonth() + 1)) {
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
    track.style.minWidth = `${Math.max(820, stops.length * 56)}px` // room for every date
    const tab = el('button', { type: 'button', title: `Go to ${name}` }, name)
    tab.addEventListener('click', () => go(own[0].i)); tabs.append(tab)
    const view = el('div', { className: 'scroller', hidden: true }, track); root.append(view)
    const y = { name, tab, view, track, done, stops }
    new ResizeObserver(() => spread(y)).observe(track)
    return y
  })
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
  for (const y of years) {
    const here = STEPS[i].date.endsWith(y.name)
    y.view.hidden = !here; y.tab.toggleAttribute('aria-current', here)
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
