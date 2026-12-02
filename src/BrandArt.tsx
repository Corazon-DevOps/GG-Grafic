import {useEffect,useState,type ReactNode} from 'react';
type Asset='icon'|'printer'|'workstation'|'studio'|'logo';
export default function BrandArt({asset,className,children}:{asset:Asset,className?:string,children:ReactNode}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{setReady(false)},[asset]);
 return <>{!ready&&children}<img src={import.meta.env.BASE_URL+'brand/'+asset+'.webp'} className={className} alt="" aria-hidden="true" draggable={false} decoding="async" onLoad={()=>setReady(true)} onError={()=>setReady(false)} style={ready?undefined:{display:'none'}}/></>;
}
