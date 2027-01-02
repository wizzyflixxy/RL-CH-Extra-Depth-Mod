'use strict';
function size(b){
 if(!Buffer.isBuffer(b)||b.length<30)return null;
 if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR')
  return ['png',b.readUInt32BE(16),b.readUInt32BE(20)];
 if(b.readUInt16BE(0)===0xffd8){
  let i=2;
  while(i+9<b.length&&b[i]===255){
   while(b[i]===255)i++;
   const mark=b[i++];if(mark===218||mark===217||i+7>b.length)break;
   const len=b.readUInt16BE(i);if(len<2||i+len>b.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(mark))return ['jpeg',b.readUInt16BE(i+5),b.readUInt16BE(i+3)];
   i+=len;
  }
 }
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
  const tag=b.toString('ascii',12,16);
  if(tag==='VP8X')return ['webp',1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
  if(tag==='VP8L')return ['webp',1+(b.readUInt16LE(21)&16383),1+((b.readUIntLE(22,3)>>6)&16383)];
  if(tag==='VP8 ')return ['webp',b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 }
 return null;
}
function picture(b){
 const d=size(b);if(!d||b.length>3500000)return null;
 const [type,w,h]=d;
 if(Math.max(w,h)<128||Math.min(w,h)<48||Math.max(w,h)>4096)return null;
 return 'data:image/'+type+';base64,'+b.toString('base64');
}
module.exports={size,picture};
