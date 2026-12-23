const paths={
 shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z M8 11l3 3 5-6',
 lab:'M4 5h16v14H4Z M8 9l3 3-3 3m5 0h3',
 policy:'M4 6h9m4 0h3M4 12h3m4 0h9M4 18h9m4 0h3M13 4h4v4h-4zM7 10h4v4H7zM13 16h4v4h-4z',
 time:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
 test:'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
 send:'M3 4l18 8-18 8 3-8zM6 12h15',
 save:'M3 6h7l2 2h9v12H3zM12 11v6m-3-3h6',
 lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4M12 14v3',
 warn:'M12 3 2 21h20L12 3zm0 6v5m0 3h.01',
 more:'M5 12h.1M12 12h.1M19 12h.1',
 run:'M6 4v16l14-8z',x:'M6 6l12 12M6 18 18 6',check:'M5 12l5 5 9-10',
 DENY:'M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 9l6 6m0-6-6 6',
 REVIEW:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 ALLOW:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 compare:'M4 4h6v16H4zM14 4h6v16h-6z',
 code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
 reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6'
};
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
