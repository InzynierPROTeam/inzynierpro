// EXTERNAL: jsdom lacks Web Animations and scrollIntoView, which ui-sdk calls on popups and lists.
if ('Element' in globalThis) {
  Object.assign(Element.prototype, { getAnimations: () => [], scrollIntoView: () => {} })
}
