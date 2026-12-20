'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => {
    try {
      callback(payload);
    } catch (_) {
      // Never let a renderer callback error break the IPC channel.
    }
  };
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('modelscout', {
  vaultStatus: () => ipcRenderer.invoke('vault:status'),
  createVault: (password) => ipcRenderer.invoke('vault:create', { password }),
  unlockVault: (password) => ipcRenderer.invoke('vault:unlock', { password }),
  lockVault: () => ipcRenderer.invoke('vault:lock'),
  resetVault: (confirmText) => ipcRenderer.invoke('vault:reset', { confirm: confirmText }),
  changePassword: (current, next) => ipcRenderer.invoke('vault:changePassword', { current, next }),
  touchActivity: () => ipcRenderer.send('vault:activity'),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', { settings }),
  resetProfiles: () => ipcRenderer.invoke('settings:resetProfiles'),

  listHistory: () => ipcRenderer.invoke('history:list'),
  getHistory: (id) => ipcRenderer.invoke('history:get', { id }),
  deleteHistory: (id) => ipcRenderer.invoke('history:delete', { id }),
  clearHistory: () => ipcRenderer.invoke('history:clear'),

  startScan: (payload) => ipcRenderer.invoke('scan:start', payload),
  startBulk: (payload) => ipcRenderer.invoke('bulk:start', payload),
  cancelScan: () => ipcRenderer.invoke('scan:cancel'),
  onScanEvent: (callback) => subscribe('scan:event', callback),
  onLocked: (callback) => subscribe('vault:locked', callback),

  exportFile: (payload) => ipcRenderer.invoke('export:save', payload),
  appInfo: () => ipcRenderer.invoke('app:info'),
  openRepository: () => ipcRenderer.invoke('app:openRepository'),
  addToCcSwitch: (payload) => ipcRenderer.invoke('ccswitch:add', payload),

  windowMinimize: () => ipcRenderer.send('window:minimize'),
  windowToggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  getWindowState: () => ipcRenderer.invoke('window:state'),
  onWindowState: (callback) => subscribe('window:state', callback)
});
