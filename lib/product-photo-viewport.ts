/** Fit the complete image in both viewport dimensions, preserving aspect ratio. */
export function fitPhotoViewport(width:number,height:number,viewportWidth:number,viewportHeight:number){
 if(![width,height,viewportWidth,viewportHeight].every(n=>Number.isFinite(n)&&n>0))return {width:0,height:0};
 const scale=Math.min(viewportWidth/width,viewportHeight/height);
 return {width:width*scale,height:height*scale};
}
