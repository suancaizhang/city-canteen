const shapes={
 angle:'<path d="M16.8 7A7 7 0 1 0 17 12m0-9v4.5h-4.5"/><path d="m8.5 7.5 4 2.5-4 2.5z"/>',
 motion:'<path d="M2 11h3l2-6 4 11 2.5-8L15 11h3"/>',
 quality:'<path d="m2 7 8-4 8 4-8 4zm1 4 7 3.5 7-3.5M3 15l7 3 7-3"/>',
 sound:'<path d="M3 8h3l4-4v12l-4-4H3z"/><path class="sound-waves" d="M13 7a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/><path class="sound-cross" d="m13 8 4 4m0-4-4 4"/>',
 next:'<path d="M4 10h12m-5-5 5 5-5 5"/>',
 back:'<path d="M16 10H4m5-5-5 5 5 5"/>',
 home:'<path d="m3 9 7-6 7 6v7H4V9m4 7v-5h4v5"/>',
 map:'<path d="m2 5 5-2 6 2 5-2v12l-5 2-6-2-5 2zm5-2v12m6-10v12"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 3.8a.8.8 0 0 1 1.2-.7l9.2 6.2a.8.8 0 0 1 0 1.4l-9.2 6.2a.8.8 0 0 1-1.2-.7z"/>',
 pause:'<path stroke-width="3.4" d="M7 4.5v11m6-11v11"/>',
 replay:'<path d="M3.5 8a6.5 6.5 0 1 1 .8 6m-.8-11v5h5"/>'
};

export function controlIcon(name){
 return '<svg class="control-icon" aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';
}
