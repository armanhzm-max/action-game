const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('leadenNightPlatform', {
  platform: 'windows-desktop',
  os: process.platform,
});
