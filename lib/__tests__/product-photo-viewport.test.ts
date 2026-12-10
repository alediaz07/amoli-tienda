import {describe,it,expect} from "vitest";
import {fitPhotoViewport} from "../product-photo-viewport";
describe("photo editor fit",()=>{
 it("fits a tall photo in an iPad landscape viewport",()=>{const p=fitPhotoViewport(1600,2400,550,320);expect(p.height).toBe(320);expect(p.width).toBeCloseTo(213.333);});
 it("fits a wide photo without cropping",()=>{expect(fitPhotoViewport(2400,1200,300,500)).toEqual({width:300,height:150});});
 it("fits a portrait mobile viewport",()=>{expect(fitPhotoViewport(1000,1500,280,420)).toBeDefined();const p=fitPhotoViewport(1000,1500,280,420);expect(p.width).toBeCloseTo(280);expect(p.height).toBeCloseTo(420);});
 it("handles the viewport before measurement",()=>{expect(fitPhotoViewport(1000,1500,0,0)).toEqual({width:0,height:0});});
});
