import {describe,it,expect} from "vitest";
import {reduceMoire,measureMoire} from "../product-photo-moire";
describe("moire suppression",()=>{
 const fixture=()=>{const a=new Uint8ClampedArray(32*24*4);for(let y=0;y<24;y++)for(let x=0;x<32;x++){const v=100+(x%2)*12;a.set([v,v,v,255],(y*32+x)*4);}return a;};
 it("does not mutate source or change off mode",()=>{const a=fixture();expect(reduceMoire(a,32,24,{mode:"off",strength:100})).toEqual(a);const before=a.slice();reduceMoire(a,32,24,{mode:"auto",strength:50});expect(a).toEqual(before);});
 it("reduces oscillation locally and leaves other pixels intact",()=>{const a=fixture(),out=reduceMoire(a,32,24,{mode:"manual",strength:100,region:{x:.25,y:.25,w:.5,h:.5}});expect(out.slice(0,32*4)).toEqual(a.slice(0,32*4));const p=(12*32+16)*4;expect(Math.abs(out[p]-out[p+4])).toBeLessThan(Math.abs(a[p]-a[p+4]));});
 it("preserves uniform color and strong boundaries",()=>{const a=new Uint8ClampedArray(8*8*4);for(let i=0;i<64;i++){const v=i%8<4?20:240;a.set([v,v,v,255],i*4);}const out=reduceMoire(a,8,8,{mode:"manual",strength:100});expect(out).toEqual(a);});
});

describe("multiscale and brush",()=>{
 it("attenuates a broad wave and leaves the input unchanged",()=>{
  const w=160,h=80,a=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.round(120+18*Math.sin(2*Math.PI*x/20));a.set([v,v,v,255],(y*w+x)*4);}
  const original=a.slice(),out=reduceMoire(a,w,h,{mode:"manual",strength:100});
  const range=(s:Uint8ClampedArray)=>{const v=Array.from({length:100},(_,i)=>s[(40*w+i+30)*4]);return Math.max(...v)-Math.min(...v);};
  expect(range(out)).toBeLessThan(range(a)*.85);expect(a).toEqual(original);
 });
 it("paints only a continuous selected area and preserves alpha",()=>{
  const w=80,h=80,a=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=100+(x%2)*20;a.set([v,v,v,255],(y*w+x)*4);}
  const opts={mode:"manual" as const,strength:100,strokes:[{radius:.10,points:[{x:.2,y:.5},{x:.8,y:.5}]}]};
  const out=reduceMoire(a,w,h,opts);
  expect(out.slice(0,w*4*10)).toEqual(a.slice(0,w*4*10));
  expect(out[(40*w+40)*4]).not.toBe(a[(40*w+40)*4]);
  const stats=measureMoire(a,out,w,h,opts);expect(stats.changed).toBeGreaterThan(0);expect(stats.selected).toBeLessThan(w*h);
  const alpha=(40*w+40)*4+3;a[alpha]=0;expect(reduceMoire(a,w,h,opts)[alpha]).toBe(0);
 });
});
