/** Separable Lanczos-3 low-pass resampling. Alpha is filtered premultiplied.
 * Row cache keeps working memory bounded; no native dependencies. */
type Tap = { index: number; weight: number };
function sinc(x: number) { return x === 0 ? 1 : Math.sin(Math.PI*x)/(Math.PI*x); }
function taps(input: number, output: number): Tap[][] {
  const scale = Math.min(1, output/input), radius = 3/scale;
  return Array.from({length:output}, (_, i) => {
    const center = (i+0.5)*input/output-0.5;
    const row: Tap[] = [];
    let sum = 0;
    for (let j=Math.max(0, Math.ceil(center-radius)); j<=Math.min(input-1,Math.floor(center+radius)); j++) {
      const x=(center-j)*scale;
      if (Math.abs(x)>=3) continue;
      const weight=sinc(x)*sinc(x/3);
      row.push({index:j,weight}); sum+=weight;
    }
    return row.map(t=>({index:t.index,weight:t.weight/sum}));
  });
}
const clamp=(x:number)=>Math.max(0,Math.min(255,x));
export function lanczosResize(source: Uint8ClampedArray, sw:number, sh:number, dw:number, dh:number): Uint8ClampedArray {
  if (![sw,sh,dw,dh].every(n=>Number.isInteger(n)&&n>0) || source.length!==sw*sh*4 || dw>sw || dh>sh) throw new Error("Dimensiones de remuestreo inválidas.");
  if (sw===dw && sh===dh) return new Uint8ClampedArray(source);
  const xs=taps(sw,dw), ys=taps(sh,dh);
  const output=new Uint8ClampedArray(dw*dh*4);
  const rows=new Map<number,Float32Array>();
  function horizontal(y:number) {
    const cached=rows.get(y); if(cached) return cached;
    const row=new Float32Array(dw*4);
    for(let x=0;x<dw;x++) {
      let r=0,g=0,b=0,a=0;
      for(const t of xs[x]) {
        const p=(y*sw+t.index)*4, alpha=source[p+3]/255, w=t.weight;
        r+=source[p]*alpha*w;g+=source[p+1]*alpha*w;b+=source[p+2]*alpha*w;a+=source[p+3]*w;
      }
      const p=x*4;row[p]=r;row[p+1]=g;row[p+2]=b;row[p+3]=a;
    }
    rows.set(y,row);return row;
  }
  for(let y=0;y<dh;y++) {
    const weights=ys[y];
    const first=weights[0].index;
    for(const key of rows.keys()) if(key<first) rows.delete(key);
    const weighted=weights.map(t=>({row:horizontal(t.index),weight:t.weight}));
    for(let x=0;x<dw;x++) {
      const p=x*4;let r=0,g=0,b=0,a=0;
      for(const t of weighted) {r+=t.row[p]*t.weight;g+=t.row[p+1]*t.weight;b+=t.row[p+2]*t.weight;a+=t.row[p+3]*t.weight;}
      const q=(y*dw+x)*4;
      if(a>0.001) {output[q]=clamp(r*255/a);output[q+1]=clamp(g*255/a);output[q+2]=clamp(b*255/a);}
      output[q+3]=clamp(a);
    }
  }
  return output;
}
