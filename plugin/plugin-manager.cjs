'use strict';

const { ipcRenderer } = require('electron');

// Publish the read-only config-page API from the plugin manager preload realm.
const ROUTE = 'extrancmOpenOrpheus';
const STATUS_CHANNEL = 'extrancm-openorpleus:config-status';
const ACTION_CHANNEL = 'extrancm-openorpleus:config-action';

exports.activate = function activate(runtime) {
  runtime.mainWorld.mount(ROUTE, {
    getStatus: () => ipcRenderer.invoke(STATUS_CHANNEL),
    runAction: (action) => ipcRenderer.invoke(ACTION_CHANNEL, String(action || '')),
  });
};

exports.deactivate = function deactivate() {};
