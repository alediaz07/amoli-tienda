export type PhotoRegion={x:number;y:number;w:number;h:number};
export type MoireOptions={mode:"off"|"auto"|"manual";strength:number;region?:PhotoRegion};
export const NO_MOIRE:MoireOptions={mode:"off",strength:0};
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
/** Conservative texture-suppression heuristic, not a semantic fabric detector.
 * Smooth low-contrast oscillations, protect strong edges, feather selected region.
 * Operates on opaque pixels; keeps transparency and never changes the source array. */
export function reduceMoire(src:Uint8ClampedArray,w:number,h:number,options:MoireOptions) {
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||src.length!==w*h*4)throw Error("Dimensiones inválidas.");
  const out=new Uint8ClampedArray(src);
  if(options.mode==="off"||!Number.isFinite(options.strength)||options.strength<=0)return out;
  const strength=clamp(options.strength/100);
  const region=options.region;
  const kernel=[1,4,6,4,1];
  // Separable Gaussian-like 5x5 low-pass, one reusable horizontal buffer.
  const horizontal=new Uint8ClampedArray(src.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4;
    for(let c=0;c<3;c++){let sum=0;for(let k=-2;k<=2;k++)sum+=src[(y*w+clamp(x+k,0,w-1))*4+c]*kernel[k+2];horizontal[p+c]=sum/16;}
  }
  const luma=(p:number)=>0.2126*src[p]+0.7152*src[p+1]+0.0722*src[p+2];
  const luminance=(x:number,y:number)=>luma((clamp(y,0,h-1)*w+clamp(x,0,w-1))*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4;
    if(src[p+3]!==255)continue;
    let mask=1;
    if(region){
      const nx=(x+0.5)/w,ny=(y+0.5)/h;
      const edge=Math.min(nx-region.x,region.x+region.w-nx,ny-region.y,region.y+region.h-ny);
      if(edge<=0)continue;
      mask=clamp(edge/Math.max(0.002,Math.min(region.w,region.h)*0.08));
    }
    // Protect pronounced structural edges in two directions and any transparent neighbor.
    let gradient=0, opaque=true;
    for(const d of [-2,2]){
      gradient=Math.max(gradient,Math.abs(luminance(x+d,y)-luma(p)),Math.abs(luminance(x,y+d)-luma(p)));
      if(src[(y*w+clamp(x+d,0,w-1))*4+3]!==255||src[(clamp(y+d,0,h-1)*w+x)*4+3]!==255)opaque=false;
    }
    if(!opaque)continue;
    const protect=1-clamp((gradient-12)/32);
    if(protect<=0)continue;
    const blur=[0,0,0];
    for(let c=0;c<3;c++)for(let k=-2;k<=2;k++)blur[c]+=horizontal[(clamp(y+k,0,h-1)*w+x)*4+c]*kernel[k+2]/16;
    const residual=Math.max(...blur.map((v,c)=>Math.abs(v-src[p+c])));
    const texture=options.mode==="auto"?clamp((residual-0.8)/5)*0.65:1;
    const blend=strength*mask*protect*texture;
    for(let c=0;c<3;c++)out[p+c]=src[p+c]+(blur[c]-src[p+c])*blend;
  }
  return out;
}
