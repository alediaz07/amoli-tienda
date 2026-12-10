import {describe,it,expect} from "vitest";
import {lanczosResize} from "../photo-resample";
import {canPreserveWebP} from "../product-photo-profile";
describe("anti-aliasing product photos",()=>{
  it("keeps flat color and alpha",()=>{
    const src=new Uint8ClampedArray(16*12*4);
    for(let i=0;i<src.length;i+=4)src.set([40,120,200,255],i);
    const out=lanczosResize(src,16,12,5,4);
    for(let i=0;i<out.length;i+=4)expect(Array.from(out.slice(i,i+4))).toEqual([40,120,200,255]);
  });
  it("filters fine alternating texture instead of reproducing full contrast",()=>{
    const src=new Uint8ClampedArray(64*32*4);
    for(let y=0;y<32;y++)for(let x=0;x<64;x++){const v=x%2?255:0;src.set([v,v,v,255],(y*64+x)*4);}
    const out=lanczosResize(src,64,32,13,8);
    for(let y=1;y<7;y++)for(let x=1;x<12;x++)expect(Math.abs(out[(y*13+x)*4]-128)).toBeLessThan(15);
  });
  it("does not introduce transparent color halos",()=>{
    const src=new Uint8ClampedArray([255,0,0,0,0,0,255,255]);
    const out=lanczosResize(src,2,1,1,1);
    expect(out[0]).toBe(0);expect(out[2]).toBe(255);expect(out[3]).toBe(128);
  });
  it("does not resample equal dimensions",()=>{
    const src=new Uint8ClampedArray([100,1,10,255]);expect(lanczosResize(src,1,1,1,1)).toEqual(src);
  });
  it("preserves compact WebP but not oversized or other format",()=>{
    expect(canPreserveWebP("image/webp",24400,1024,1536)).toBe(true);
    expect(canPreserveWebP("image/webp",24400,1024,2500)).toBe(false);
    expect(canPreserveWebP("image/webp",600000,1024,1536)).toBe(false);
    expect(canPreserveWebP("image/jpeg",24400,1024,1536)).toBe(false);
  });
});
