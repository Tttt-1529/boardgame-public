export const items = [
  ['罗盘', 'compass', '#56786d'],
  ['铜铃', 'bell', '#b17342'],
  ['羽笔', 'quill', '#776386'],
  ['航灯', 'lantern', '#a95147'],
  ['潮册', 'book', '#3e7184'],
  ['贝壳', 'shell', '#ab7960'],
  ['钥匙', 'key', '#866d4b'],
  ['海瓶', 'bottle', '#537d8d'],
  ['纸帆', 'sail', '#617347'],
  ['珊瑚', 'coral', '#a8626b']
];
const art = {
  compass:'<circle cx="24" cy="24" r="17"/><path d="m19 19 14-5-5 15-14 5zM19 19l9 10"/>',
  bell:'<path d="M10 33h28c-4-5-6-8-6-16a8 8 0 1 0-16 0c0 8-2 11-6 16Zm9 3a5 5 0 1 0 10 0M24 9V5"/>',
  quill:'<path d="M39 8c-4 18-11 28-25 27 0-14 10-23 25-27ZM9 41 31 18m-14 14 7 1m0-8-1-7"/>',
  lantern:'<path d="M14 13h20l6 24H8l6-24Zm3-1 3-7h8l3 7M20 13l-3 23m11-23 3 23m-18 5h22"/>',
  book:'<path d="M6 12c7-3 12-1 18 2 6-3 12-5 18-2v25c-7-2-13-1-18 2-5-3-11-4-18-2V12Zm18 2v25m-13-18 7 1m12 0 7-1m-26 8 7 1"/>',
  shell:'<path d="M13 37c-7-5-10-14-5-22 4-7 13-11 21-8 13 4 17 21 6 30H13Zm11 0V13m-4 23L12 19m16 17 8-17M15 41h18"/>',
  key:'<path d="M26 9a10 10 0 1 0 10 16l8 8-4 4-4-4-4 4-7-9A10 10 0 0 0 26 9Zm-3 7h.1"/>',
  bottle:'<path d="M17 6h14v5h-3v8c6 4 9 7 9 14v7H11v-7c0-7 3-10 9-14v-8h-3V6Zm-5 25c8-5 14 1 24-2"/>',
  sail:'<path d="M6 34h36l-7 7H13l-7-7Zm18-3V7l15 22H26M12 29l8-15v15h-8Z"/>',
  coral:'<path d="M23 39V18l-7-6m7 17-11-5-5-9m16 4 9-8V5m-9 30 12-9 5-9M11 41h26"/>'
};
const [dark,cream]=['#18343c','#f4e9ce'];
export function icon(id) {
  const descriptor = items[id];
  if (!descriptor) return '';
  const [label,name,tone] = descriptor;
  return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22" fill="'+tone+'" stroke="'+dark+'" stroke-width="1.25"/><circle cx="24" cy="24" r="19.3" fill="none" stroke="'+cream+'" opacity=".48"/><g fill="none" stroke="'+cream+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.35">'+art[name]+'</g></svg>';
}
export function describe(c) {
  const a=items[c.a][0], b=items[c.b]?.[0];
  return {
    at:()=>a+' 在 '+(c.b+1)+' 号柜。',
    not:()=>a+' 不在 '+(c.b+1)+' 号柜。',
    left:()=>a+' 在 '+b+' 的左边（不一定相邻）。',
    next:()=>a+' 和 '+b+' 相邻。',
    apart:()=>a+' 和 '+b+' 之间恰有一个柜。',
    rightOf:()=>a+' 紧靠 '+b+' 的右边。'
  }[c.kind]();
}
