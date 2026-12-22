import { decode } from 'fast-png';
import { File, Paths } from 'expo-file-system';

// GIF89a with a shared palette and bounded LZW blocks. Clear codes keep codes at 9 bits.
export async function makeGif(frames:string[]) {
  const images=frames.map(s=>decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));
  const first=images[0];
  if(!first) throw new Error('No frames');
  const {width,height}=first;
  const palette:number[][]=[[23,23,23],[242,242,242],[40,40,40],[247,245,240],[240,213,46],[243,24,178],[38,187,110],[75,124,240],[213,93,28],[147,103,241]];
  for(let r=0;r<6;r++)for(let g=0;g<6;g++)for(let b=0;b<6;b++)palette.push([r*51,g*51,b*51]);
  for(let i=0;palette.length<256;i++) {const v=Math.round(i*255/29);palette.push([v,v,v]);}
  const bytes:number[]=[];
  const byte=(...v:number[])=>bytes.push(...v);
  const str=(s:string)=>{for(let i=0;i<s.length;i++)bytes.push(s.charCodeAt(i));};
  const u16=(v:number)=>byte(v&255,(v>>8)&255);
  str('GIF89a');u16(width);u16(height);byte(0xF7,0,0);
  palette.forEach(c=>byte(...c));
  byte(0x21,0xFF,0x0B);str('NETSCAPE2.0');byte(3,1,0,0,0);
  const cache=new Map<number,number>();
  function nearest(r:number,g:number,b:number) {
    const key=(r<<16)|(g<<8)|b;
    const old=cache.get(key);if(old!==undefined)return old;
    let best=0,dist=Infinity;
    for(let i=0;i<256;i++){const c=palette[i];const d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2;if(d<dist){dist=d;best=i;if(!d)break;}}
    cache.set(key,best);return best;
  }
  for(const im of images) {
    if(im.width!==width||im.height!==height)throw new Error('Frame size mismatch');
    byte(0x21,0xF9,4,4);u16(Math.round(400/frames.length));byte(0,0);
    byte(0x2C);u16(0);u16(0);u16(width);u16(height);byte(0,8);
    const packed:number[]=[];let bits=0,acc=0;
    function code(v:number){acc|=v<<bits;bits+=9;while(bits>=8){packed.push(acc&255);acc>>>=8;bits-=8;}}
    let count=0;code(256);
    for(let i=0;i<width*height;i++){
      if(count===200){code(256);count=0;}
      const off=i*im.channels;
      code(nearest(im.data[off],im.data[off+1]??im.data[off],im.data[off+2]??im.data[off]));count++;
    }
    code(257);if(bits)packed.push(acc&255);
    for(let i=0;i<packed.length;i+=255){const block=packed.slice(i,i+255);byte(block.length,...block);}
    byte(0);
  }
  byte(0x3B);
  const file=new File(Paths.cache,`nib-moving-${Date.now()}.gif`);
  file.create();await file.write(Uint8Array.from(bytes));return file.uri;
}
