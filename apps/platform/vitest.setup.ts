// EXTERNAL: jsdom lacks Web Animations and scrollIntoView, which ui-sdk calls on popups and lists.
if ('Element' in globalThis) {
  Object.assign(Element.prototype, { getAnimations: () => [], scrollIntoView: () => {} })
}

// EXTERNAL: React repeats this warning on every render after a streaming server render in the same process.
const reportError = console.error

console.error = (...message: Array<unknown>) => {
  if (!String(message[0]).startsWith('Detected multiple renderers')) {
    reportError(...message)
  }
}
