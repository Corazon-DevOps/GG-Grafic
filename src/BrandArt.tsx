import {useState,type ReactNode} from 'react';
type Asset='icon'|'printer'|'workstation'|'studio'|'logo';
export default function BrandArt({asset,className,children}:{asset:Asset,className?:string,children:ReactNode}){
 const [loaded,setLoaded]=useState<Asset|null>(null);
 const ready=loaded===asset;
 return <>{!ready&&children}<img key={asset} src={'/brand/'+asset+'.webp'} className={ready?className:undefined} alt="" aria-hidden="true" draggable={false} decoding="async" onLoad={()=>setLoaded(asset)} onError={()=>setLoaded(null)} style={ready?undefined:{display:'none'}}/></>;
}
