const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Polyfill Node's `crypto` module for React Native.
// Axios 1.x uses crypto.randomFillSync; Hermes provides globalThis.crypto
// (Web Crypto API), so the polyfill bridges the two with no extra packages.
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  crypto: path.resolve(__dirname, './crypto-polyfill.js'),
};

module.exports = config;
