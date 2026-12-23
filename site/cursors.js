// Pixel-cursors: bitmap → SVG (1 = zwarte rand, 2 = witte vulling), 2× geschaald
function pixCursor(rows,hx,hy,fallback,sc=2){
  const w=Math.max(...rows.map(r=>r.length)),h=rows.length;let r='';
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
    if(ch==='1'||ch==='2')r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${ch==='1'?'#000':'#fff'}"/>`;}));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*sc}" height="${h*sc}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${r}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hx*sc} ${hy*sc}, ${fallback}`;
}
const ARROW=['1','11','121','1221','12221','122221','1222221','12222221','122222221','1222222221',
  '12222211111','1221221','121.1221','11..1221','1....1221','.....1221','......11'];
const HAND=['.....11','....1221','....1221','....1221','....1221111','....12212212111','.11.122122122121',
  '1221122222222221','1222122222222221','.122222222222221','..12222222222221','..1222222222221',
  '...122222222221','...12222222221','....1222222221','....1111111111'];
const CROSS=['......111','......121','......121','......121','......121','......111',
  '111111...111111','122221.2.122221','111111...111111',
  '......111','......121','......121','......121','......121','......111'];

const style = document.createElement('style');
style.textContent = `html,label,select,input[type=range]{cursor:${pixCursor(ARROW,0,0,'default')}}
a,button{cursor:${pixCursor(HAND,5,0,'pointer')}}
#c{cursor:${pixCursor(CROSS,7,5,'crosshair')}}`;
document.head.append(style);
