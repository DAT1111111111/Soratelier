'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const invoke=channel=>(...args)=>ipcRenderer.invoke('studio:'+channel,...args);
const send=channel=>(...args)=>ipcRenderer.send('studio:'+channel,...args);
contextBridge.exposeInMainWorld('soraDesktop',Object.freeze({
 deflateSegment:invoke('deflate-segment'),
 pick:invoke('pick'),read:invoke('read'),abortRead:invoke('abort-read'),
 begin:invoke('begin'),write:invoke('write'),commit:invoke('commit'),abortSave:invoke('abort-save'),
 appearance:send('appearance'),setProject:send('use-project'),ready:send('ready'),closeResult:send('close-result'),askClose:invoke('ask-close'),
 onClose:handler=>ipcRenderer.on('studio:close-request',()=>handler()),
 onOpen:handler=>ipcRenderer.on('studio:open-request',(_e,id)=>handler(id))
}));
