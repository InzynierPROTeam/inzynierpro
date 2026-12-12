Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true, configurable: true })

window.matchMedia = query => ({
  matches: false,
  media: query,
  onchange: null,
  // oxlint-disable-next-line typescript/no-deprecated -- Required legacy member of the MediaQueryList test double.
  addListener() {},
  // oxlint-disable-next-line typescript/no-deprecated -- Required legacy member of the MediaQueryList test double.
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => true,
})

// EXTERNAL: jsdom lacks Web Animations and scrollIntoView, which ui-sdk calls on popups and lists.
Object.assign(Element.prototype, { getAnimations: () => [], scrollIntoView: () => {} })

// EXTERNAL: jsdom has no layout, which ProseMirror reads to scroll the selection into view.
const noRects = Object.assign([], { item: () => null })

Object.assign(Range.prototype, {
  getClientRects: () => noRects,
  getBoundingClientRect: () => new DOMRect(),
})

Object.assign(Text.prototype, { getClientRects: () => noRects })
