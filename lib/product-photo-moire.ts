export type PhotoRegion={x:number;y:number;w:number;h:number};
export type BrushPoint={x:number;y:number};
export type BrushStroke={radius:number;points:BrushPoint[]};
export type MoireOptions={mode:"off"|"auto"|"manual";strength:number;region?:PhotoRegion;strokes?:BrushStroke[]};
export type MoireStats={selected:number;changed:number;percent:number;meanDelta:number};
export const NO_MOIRE:MoireOptions={mode:"off",strength:0};
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
/** Paint a feathered mask at bounded resolution; radius is relative to short side. */
export function makeBrushMask(w:number,h:number,strokes:BrushStroke[]){
 const scale=Math.min(1,512/Math.max(w,h)),mw=Math.max(1,Math.round(w*scale)),mh=Math.max(1,Math.round(h*scale));
 const data=new Uint8Array(mw*mh);
 for(const stroke of strokes){
  const radius=Math.max(1,clamp(stroke.radius,.005,.25)*Math.min(mw,mh));
  const stamp=(x:number,y:number)=>{
   const cx=x*mw,cy=y*mh;
   for(let j=Math.max(0,Math.floor(cy-radius));j<=Math.min(mh-1,Math.ceil(cy+radius));j++)
   for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(mw-1,Math.ceil(cx+radius));i++){
    const d=Math.hypot(i+.5-cx,j+.5-cy)/radius;
    if(d<1){const k=j*mw+i;data[k]=Math.max(data[k],Math.round(255*clamp((1-d)/.25)));}
   }
  };
  let last:BrushPoint|undefined;
  for(const p of stroke.points){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
   if(last){const n=Math.max(1,Math.ceil(Math.hypot((p.x-last.x)*mw,(p.y-last.y)*mh)/(radius*.35)));
    for(let i=1;i<=n;i++)stamp(last.x+(p.x-last.x)*i/n,last.y+(p.y-last.y)*i/n);
   }else stamp(p.x,p.y);
   last=p;
  }
 }
 return {data,width:mw,height:mh};
}
function selection(w:number,h:number,options:MoireOptions){
 const brush=options.strokes?.length?makeBrushMask(w,h,options.strokes):null;
 const region=options.region;
 return (x:number,y:number)=>{
  if(options.mode!=="manual")return 1;
  if(brush)return brush.data[Math.min(brush.height-1,Math.floor((y+.5)*brush.height/h))*brush.width+Math.min(brush.width-1,Math.floor((x+.5)*brush.width/w))]/255;
  if(!region)return 1;
  const nx=(x+.5)/w,ny=(y+.5)/h;
  const edge=Math.min(nx-region.x,region.x+region.w-nx,ny-region.y,region.y+region.h-ny);
  return clamp(edge/Math.max(.002,Math.min(region.w,region.h)*.08));
 };
}
/** Separable range-gated smoothing: strong RGB edges and transparent pixels
 * are excluded rather than averaged into the surrounding fabric. */
function smooth(src:Uint8ClampedArray,w:number,h:number,radius:number,horizontal:boolean,cutoff:number){
 const out=new Uint8ClampedArray(src.length);
 const offsets=[...new Set(Array.from({length:9},(_,i)=>Math.round((i-4)*radius/4)))];
 const weights=offsets.map(d=>Math.exp(-1.6*(d/radius)**2));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4, a=src[p+3];out[p+3]=a;
  if(a!==255){out[p]=src[p];out[p+1]=src[p+1];out[p+2]=src[p+2];continue;}
  let r=0,g=0,b=0,sum=0;
  for(let i=0;i<offsets.length;i++){
   const d=offsets[i],xx=horizontal?clamp(x+d,0,w-1):x,yy=horizontal?y:clamp(y+d,0,h-1);
   const q=(yy*w+xx)*4;if(src[q+3]!==255)continue;
   const diff=Math.max(Math.abs(src[q]-src[p]),Math.abs(src[q+1]-src[p+1]),Math.abs(src[q+2]-src[p+2]));
   if(diff>=cutoff)continue;
   const weight=weights[i]*(1-diff/cutoff)**2;
   r+=src[q]*weight;g+=src[q+1]*weight;b+=src[q+2]*weight;sum+=weight;
  }
  out[p]=r/sum;out[p+1]=g/sum;out[p+2]=b/sum;
 }
 return out;
}
/** Multi-scale texture attenuation, not a semantic garment detector. */
export function reduceMoire(src:Uint8ClampedArray,w:number,h:number,options:MoireOptions){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||src.length!==w*h*4)throw Error("Dimensiones inválidas.");
 const out=new Uint8ClampedArray(src);
 if(options.mode==="off"||!Number.isFinite(options.strength)||options.strength<=0)return out;
 const strength=clamp(options.strength/100),factor=Math.max(.5,Math.max(w,h)/1600);
 const radii=[...new Set([2,8,24].map(n=>Math.max(1,Math.round(n*factor))))];
 const cutoff=options.mode==="auto"?52:85;
 let filtered=src;
 for(const radius of radii)filtered=smooth(smooth(filtered,w,h,radius,true,cutoff),w,h,radius,false,cutoff);
 const mask=selection(w,h,options);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4;if(src[p+3]!==255)continue;
  const blend=strength*mask(x,y)*(options.mode==="auto"?.8:1);
  if(blend===0)continue;
  for(let c=0;c<3;c++)out[p+c]=src[p+c]+(filtered[p+c]-src[p+c])*blend;
 }
 return out;
}
/** Measure the actual filter contribution before any lossy encoding. */
export function measureMoire(before:Uint8ClampedArray,after:Uint8ClampedArray,w:number,h:number,options:MoireOptions):MoireStats{
 const mask=selection(w,h,options);let selected=0,changed=0,total=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4;if(before[p+3]!==255||mask(x,y)<=0)continue;
  selected++;let max=0;
  for(let c=0;c<3;c++){const d=Math.abs(before[p+c]-after[p+c]);total+=d;max=Math.max(max,d);}
  if(max>=3)changed++;
 }
 return {selected,changed,percent:selected?100*changed/selected:0,meanDelta:selected?total/(selected*3):0};
}
