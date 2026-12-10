import {describe,it,expect} from "vitest";
import {reduceMoire} from "../product-photo-moire";
describe("moire suppression",()=>{
 const fixture=()=>{const a=new Uint8ClampedArray(32*24*4);for(let y=0;y<24;y++)for(let x=0;x<32;x++){const v=100+(x%2)*12;a.set([v,v,v,255],(y*32+x)*4);}return a;};
 it("does not mutate source or change off mode",()=>{const a=fixture();expect(reduceMoire(a,32,24,{mode:"off",strength:100})).toEqual(a);const before=a.slice();reduceMoire(a,32,24,{mode:"auto",strength:50});expect(a).toEqual(before);});
 it("reduces oscillation locally and leaves other pixels intact",()=>{const a=fixture(),out=reduceMoire(a,32,24,{mode:"manual",strength:100,region:{x:.25,y:.25,w:.5,h:.5}});expect(out.slice(0,32*4)).toEqual(a.slice(0,32*4));const p=(12*32+16)*4;expect(Math.abs(out[p]-out[p+4])).toBeLessThan(Math.abs(a[p]-a[p+4]));});
 it("preserves uniform color and strong boundaries",()=>{const a=new Uint8ClampedArray(8*8*4);for(let i=0;i<64;i++){const v=i%8<4?20:240;a.set([v,v,v,255],i*4);}const out=reduceMoire(a,8,8,{mode:"manual",strength:100});expect(out).toEqual(a);});
});
