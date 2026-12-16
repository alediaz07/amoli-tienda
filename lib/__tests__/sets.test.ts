import {describe, expect, it} from "vitest";
import { expandSetItems, componentItem, resolveSet, setHasStock, catalogPrice } from "../sets";
import { applyChanges, planReservation } from "../data/stock";
import type { Product, SetSelection } from "../types";

const piece = (id: string, category: Product["category"], price: number, size: "S"|"M"): Product => ({
  id, name:id, slug:id, category, price, active:true, featured:false, createdAt:0, tagline:"",description:"",details:[],fabric:"",images:["ph:#000"],lowStockThreshold:1,
  variants:[{id:id+"-v",size,color:"Negro",colorHex:"#000",sku:id,stock:2}]
});
const upper=piece("top","tops",16990,"S"), lower=piece("short","shorts",17990,"M");
const set:Product={...piece("olivia","sets",34980,"S"),variants:[],setConfig:{upperIds:[upper.id],lowerIds:[lower.id],allowSeparate:true,specialPrice:32000}};
const selection:SetSelection={upper:{productId:upper.id,variantId:upper.variants[0].id},lower:{productId:lower.id,variantId:lower.variants[0].id}};
const line={...componentItem(set,upper.variants[0],1),setSelection:selection};
const products=[set,upper,lower];

describe("linked sets",()=>{
  it("resolves independent sizes and prices; expands to two real stock lines",()=>{
    const items=expandSetItems(products,[line]);
    expect(items.map(i=>[i.productId,i.size,i.price])).toEqual([["top","S",16990],["short","M",15010]]);
    const result=applyChanges(products,planReservation(products,items));
    expect(result.slice(1).map(p=>p.variants[0].stock)).toEqual([1,1]);
    expect(catalogPrice(set,products)).toBe(16990);
  });
  it("blocks a pair containing an unlinked or hidden product",()=>{
    expect(resolveSet(set,[set,{...upper,active:false},lower],selection)).toBeNull();
    expect(()=>expandSetItems(products,[{...line,setSelection:{...selection,upper:{productId:lower.id,variantId:lower.variants[0].id}}}])).toThrow();
  });
  it("rejects combined demand from single pieces and sets when stock is insufficient",()=>{
    const items=expandSetItems(products,[line,componentItem(upper,upper.variants[0],2)]);
    expect(()=>planReservation(products,items)).toThrow();
  });
  it("preserves original sum when special price is higher, and excludes unavailable full pairs",()=>{
    expect(resolveSet({...set,setConfig:{...set.setConfig!,specialPrice:40000}},products,selection)?.price).toBe(34980);
    const empty={...lower,variants:[{...lower.variants[0],stock:0}]};
    expect(setHasStock({...set,setConfig:{...set.setConfig!,allowSeparate:false}},[set,upper,empty])).toBe(false);
  });
  it("only reserves physical units for preorders",()=>{
    const p={...upper,variants:[{...upper.variants[0],stock:1,preorder:true}]};
    expect(planReservation([p],[componentItem(p,p.variants[0],3)])[0].delta).toBe(-1);
  });
});
