/**
 * Minimal crypto polyfill for React Native (Hermes engine).
 *
 * Axios 1.x imports Node's `crypto` module solely to call `randomFillSync`.
 * Hermes (RN 0.71+) exposes the Web Crypto API via `globalThis.crypto`,
 * so we bridge the two here.  No native modules, no extra packages needed.
 */

const randomFillSync = (buffer) => {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(buffer);
  } else {
    // Fallback for environments without Web Crypto (e.g. old Jest environment)
    for (let i = 0; i < buffer.length; i++) {
      buffer[i] = Math.floor(Math.random() * 0x100000000);
    }
  }
  return buffer;
};

module.exports = { randomFillSync };
