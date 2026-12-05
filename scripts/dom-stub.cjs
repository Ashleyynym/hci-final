// Minimal browser globals so the screens can be rendered under node.
const store = new Map()
const listeners = []
globalThis.window = {
  location: { hash: '#/listings', origin: 'http://localhost', pathname: '/' },
  history: { length: 1, replaceState() {}, back() {} },
  addEventListener: (t, f) => listeners.push([t, f]),
  removeEventListener: () => {},
  dispatchEvent: () => {},
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
}
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
}
globalThis.HashChangeEvent = class {}
globalThis.document = { querySelector: () => null, createElement: () => ({ getContext: () => null }) }
try { Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }) } catch {}
