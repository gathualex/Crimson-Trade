import { useSyncExternalStore } from "react";
export type CartEntry={slug:string;quantity:number};
let cachedRaw:string|undefined;
let cachedItems:CartEntry[]=[];
const emptySnapshot:CartEntry[]=[];
export function readCart():CartEntry[]{const raw=localStorage.getItem("crimson-cart")||"[]";if(raw!==cachedRaw){cachedRaw=raw;try{cachedItems=JSON.parse(raw) as CartEntry[];}catch{cachedItems=[];}}return cachedItems;}
export function subscribeCart(listener:()=>void){window.addEventListener("cart-updated",listener);return()=>window.removeEventListener("cart-updated",listener);}
export function getServerCart(){return emptySnapshot;}
export function setCart(items:CartEntry[]){const raw=JSON.stringify(items);localStorage.setItem("crimson-cart",raw);cachedRaw=raw;cachedItems=items;window.dispatchEvent(new Event("cart-updated"));}
export function useCart(){return useSyncExternalStore(subscribeCart,readCart,getServerCart);}
