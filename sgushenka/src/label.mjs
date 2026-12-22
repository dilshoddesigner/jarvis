// Векторная развёртка этикетки: координаты сняты с выпрямленного фото банки. 3000x900 = 360°
import { writeFileSync } from 'fs';
const B='#1f7fd0',N='#2b2580',W='#f3f3f1',F='font-family="Liberation Sans" font-weight="700"';
const poly=(p,f)=>`<polygon points="${p}" fill="${f}"/>`;
const t=(x,y,s,w,str,extra='')=>`<text x="${x}" y="${y}" font-size="${s}" textLength="${w}" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="${W}" stroke="${W}" ${F} ${extra}>${str}</text>`;
const front=`<g>
<path d="M-12 45 L154 212 L200 178 L402 178 L510 100 L618 178 L820 178 L866 212 L1032 45" fill="none" stroke="${B}" stroke-width="42"/>
${poly('0,112 138,255 0,392',N)}${poly('1020,112 882,255 1020,392',N)}
${poly('0,374 222,602 402,608 510,684 618,608 798,602 1020,374 1020,560 752,862 268,862 0,560',N)}
<path d="M-10 602 L240 872 M1030 602 L780 872" stroke="${B}" stroke-width="36"/>
${poly('16,379 203,183 412,183 510,113 608,183 817,183 1004,379 806,605 615,608 510,682 405,608 214,605',W)}
${poly('52,379 224,210 420,212 510,148 600,212 796,210 968,379 792,582 598,582 510,650 422,582 228,582',B)}
${poly('510,180 463,215 557,215',W)}${poly('466,586 554,586 510,621',W)}
${t(512,392,146,672,'МОЛОКО','stroke-width="7"')}${t(510,484,62,664,'ЦЕЛЬНОЕ СГУЩЕННОЕ','stroke-width="1.6"')}${t(512,558,62,326,'С САХАРОМ','stroke-width="1.6"')}
${t(512,780,92,302,'ГОСТ','stroke-width="5"')}${t(512,832,42,300,'31688-2012','stroke-width="1.4"')}
<g transform="translate(122 556) rotate(46)">${t(0,0,42,252,'ЖИРНОСТЬ','stroke-width="1.5"')}${t(-14,42,42,112,'8,5%','stroke-width="1.5"')}</g>
<g transform="translate(898 556) rotate(-47)">${t(0,0,42,252,'ЖИРНОСТЬ','stroke-width="1.5"')}${t(14,42,42,112,'8,5%','stroke-width="1.5"')}</g></g>`;
const line=(x,y,s,str,w=400)=>`<text x="${x}" y="${y}" font-size="${s}" font-family="Liberation Sans" font-weight="${w}" fill="#26262e">${str}</text>`;
const body=['Продукт молокосодержащий не является.','Изготовлено из цельного коровьего','молока. Без растительных жиров.','ГОСТ 31688-2012.','','СОСТАВ: молоко цельное, сахар.','','ПИЩЕВАЯ ЦЕННОСТЬ в 100 г:','жир — 8,5 г; белок — 7,2 г;','углеводы — 55,5 г.','Энергетическая ценность — 330 ккал.','','Хранить при температуре от 0 до 10 °С.','После вскрытия хранить в холодильнике.','Масса нетто 380 г.'];
body[0]='Молоко цельное сгущенное с сахаром.';
const info=(k)=>`<rect x="1020" y="70" width="460" height="772" fill="${W}"/>${line(1050,130,34,'МОЛОКО ЦЕЛЬНОЕ',700)}${line(1050,168,34,'СГУЩЕННОЕ',700)}
${body.map((b,i)=>line(1050,220+i*29,22,b,/^[А-Я]{4,}:|^ПИЩ/.test(b)?700:400)).join('')}
${k?`<circle cx="1390" cy="745" r="62" fill="none" stroke="${B}" stroke-width="9"/><text x="1390" y="760" text-anchor="middle" font-size="40" ${F} fill="${B}">380 г</text>`:''}
<g transform="translate(1050 690)">${[...'3121132112312113211231211321123112']. map((c,i,a)=>{const x=a.slice(0,i).reduce((s,v)=>s+ +v+1,0)*2.4;return i%2?'':`<rect x="${x}" width="${c*2.6}" height="105" fill="#222"/>`}).join('')}</g>`;
const half=k=>`${front}${info(k)}`;
const strip=`<rect y="15" width="3000" height="46" fill="${B}"/><rect y="843" width="3000" height="42" fill="${B}"/>`;
// лицевая сторона по центру: u=.5
const x0=1500-510;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3000 900" width="4096" height="1229"><rect width="3000" height="900" fill="${W}"/>
<g transform="translate(${x0} 0)">${half(1)}</g><g transform="translate(${x0+1500} 0)">${half(0)}</g><g transform="translate(${x0-1500} 0)">${half(0)}</g>${strip}</svg>`;
writeFileSync(new URL('../assets/label.svg',import.meta.url),svg);
