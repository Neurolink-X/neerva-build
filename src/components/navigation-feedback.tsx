"use client";
import {useEffect,useRef} from "react";
import {usePathname,useRouter,useSearchParams} from "next/navigation";
import {navigationPath,prefetchPath,takePrefetch,allowSpeculativeNetwork,allowStudioWarmup,studioWarmupDelay,type NetworkHint} from "@/modules/navigation/intent";
export function NavigationFeedback(){
 const router=useRouter(),pathname=usePathname(),search=useSearchParams().toString();
 const navigationStart=useRef<number|null>(null);
 const bar=useRef<HTMLDivElement>(null),deadline=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),recent=useRef(new Map<string,number>());
 useEffect(()=>{clearTimeout(deadline.current);bar.current?.removeAttribute("data-active");if(navigationStart.current!==null){const ms=performance.now()-navigationStart.current;navigationStart.current=null;if(Number.isFinite(ms)&&ms>=0)window.dispatchEvent(new CustomEvent("neerva:navigation-timing",{detail:{durationMs:Math.round(ms),viewport:window.innerWidth<=760?"mobile":"desktop"}}));}},[pathname,search]);
 useEffect(()=>{
  let hover:ReturnType<typeof setTimeout>|undefined;
  function stop(){navigationStart.current=null;clearTimeout(deadline.current);bar.current?.removeAttribute("data-active")}
  function start(){if(document.visibilityState==="hidden")return;navigationStart.current=performance.now();bar.current?.setAttribute("data-active","true");clearTimeout(deadline.current);deadline.current=setTimeout(stop,15000)}
  function anchor(target:EventTarget|null){return target instanceof Element?target.closest<HTMLAnchorElement>("a[href]"):null}
  function ordinary(a:HTMLAnchorElement){return (!a.target||a.target==="_self")&&!a.hasAttribute("download")&&a.getAttribute("aria-disabled")!=="true"}
  function click(e:MouseEvent){const a=anchor(e.target);if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!a||!ordinary(a)||!navigationPath(a.href,location.href))return;start()}
  function intent(a:HTMLAnchorElement){const conn=(navigator as Navigator&{connection?:NetworkHint}).connection;if(!allowSpeculativeNetwork(conn,navigator.onLine,document.visibilityState==="visible"))return;const path=prefetchPath(a.href,location.href);if(path&&takePrefetch(recent.current,path,Date.now())){try{router.prefetch(path)}catch{recent.current.delete(path)}}}
  // Touch devices have no hover. Start the one public Studio shell only on
  // genuine touch intent; the click still follows its normal Next route.
  function touchIntent(e:PointerEvent){const a=anchor(e.target);if(e.pointerType==="touch"&&e.isPrimary&&a&&ordinary(a)&&a.hasAttribute("data-intent-prefetch")&&["/design-studio","/design-studio/visualizer"].includes(prefetchPath(a.href,location.href)??""))intent(a)}
  function hoverStart(e:PointerEvent){const a=anchor(e.target);if(e.pointerType==="touch"||!a||!ordinary(a)||!a.hasAttribute("data-intent-prefetch")||e.relatedTarget instanceof Node&&a.contains(e.relatedTarget))return;clearTimeout(hover);hover=setTimeout(()=>intent(a),100)}
  function hoverEnd(e:PointerEvent){const a=anchor(e.target);if(a&&e.relatedTarget instanceof Node&&a.contains(e.relatedTarget))return;clearTimeout(hover)}
  function focus(e:FocusEvent){const a=anchor(e.target);if(a&&ordinary(a)&&a.hasAttribute("data-intent-prefetch"))intent(a)}
  function pending(){start()}
  function visibility(){if(document.visibilityState==="hidden"){stop();clearTimeout(hover)}}
  document.addEventListener("click",click,true);document.addEventListener("pointerdown",touchIntent,{passive:true});document.addEventListener("pointerover",hoverStart,{passive:true});document.addEventListener("pointerout",hoverEnd,{passive:true});document.addEventListener("focusin",focus);window.addEventListener("neerva:navigation-start",pending);window.addEventListener("pageshow",stop);window.addEventListener("popstate",stop);document.addEventListener("visibilitychange",visibility);
  return()=>{stop();clearTimeout(hover);document.removeEventListener("click",click,true);document.removeEventListener("pointerdown",touchIntent);document.removeEventListener("pointerover",hoverStart);document.removeEventListener("pointerout",hoverEnd);document.removeEventListener("focusin",focus);window.removeEventListener("neerva:navigation-start",pending);window.removeEventListener("pageshow",stop);window.removeEventListener("popstate",stop);document.removeEventListener("visibilitychange",visibility)}
 },[router]);
 // One route warm-up on a healthy link after the current page is ready.
 // Never warm 3D, catalogue queries or private data; no slow-link speculation.
 useEffect(()=>{
  if(pathname!=="/")return;
  const nav=navigator as Navigator&{connection?:NetworkHint;deviceMemory?:number};
  let timer:ReturnType<typeof setTimeout>|undefined, idle:number|undefined,disposed=false;
  const eligible=()=>allowStudioWarmup(nav.connection,{cores:nav.hardwareConcurrency,memory:nav.deviceMemory},navigator.onLine,document.visibilityState==="visible");
  const warm=()=>{if(disposed||!eligible()||!document.querySelector('a[href="/design-studio"][data-intent-prefetch]')||!takePrefetch(recent.current,"/design-studio",Date.now()))return;try{router.prefetch("/design-studio")}catch{recent.current.delete("/design-studio")}};
  const schedule=()=>{if(!eligible())return;timer=setTimeout(()=>{if("requestIdleCallback" in window)idle=window.requestIdleCallback(warm,{timeout:2500});else warm()},studioWarmupDelay(nav.connection!))};
  if(document.readyState==="complete")schedule();else window.addEventListener("load",schedule,{once:true});
  return()=>{disposed=true;clearTimeout(timer);if(idle!==undefined)window.cancelIdleCallback(idle);window.removeEventListener("load",schedule)};
 },[router,pathname]);
 return <div ref={bar} className="neerva-navigation-feedback" role="status" aria-live="polite"><span>Opening page…</span></div>
}
