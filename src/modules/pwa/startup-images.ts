// Device CSS dimensions and DPR. Only these finite, reviewed sizes can render.
const devices=[[375,667,2],[375,812,3],[390,844,3],[393,852,3],[402,874,3],[414,896,2],[414,896,3],[428,926,3],[430,932,3],[440,956,3],[768,1024,2],[810,1080,2],[820,1180,2],[834,1194,2],[834,1210,2],[1024,1366,2],[1032,1376,2]] as const;
export const startupImages=devices.flatMap(([w,h,dpr])=>["portrait","landscape"].map(orientation=>{
 const width=(orientation==="portrait"?w:h)*dpr,height=(orientation==="portrait"?h:w)*dpr;
 return {url:`/pwa-startup-v3/${width}x${height}`,media:`(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: ${orientation})`,width,height};
}));
export const startupSizes=[...new Set(startupImages.map(item=>item.width+"x"+item.height))];
