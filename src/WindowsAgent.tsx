import {createContext,useContext,useEffect,useState,useRef,type ReactNode} from 'react';
const base='http://127.0.0.1:17828';
type Health={version:string,computer:string,repairOpen?:boolean};
type Agent={health:Health|null,paired:boolean,connect:(key:string)=>Promise<void>,disconnect:()=>void,call:<T>(path:string,method?:'GET'|'POST')=>Promise<T>};
const Context=createContext<Agent|null>(null);
export function useAgent(){const c=useContext(Context);if(!c)throw new Error('Agente indisponível');return c}
async function request<T>(key:string,path:string,method:'GET'|'POST'='GET'):Promise<T>{
 const controller=new AbortController();const timer=window.setTimeout(()=>controller.abort(),method==='POST'?120000:20000);
 try{const res=await fetch(base+path,{method,headers:{Authorization:'Bearer '+key},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});if(!res.ok)throw new Error(res.status===409?'Operação cancelada.':res.status===401?'Pareamento inválido.':'Não foi possível concluir a operação local.');return await res.json() as T}finally{window.clearTimeout(timer)}
}
export default function WindowsAgent({children}:{children:ReactNode}){
 const key=useRef('');const epoch=useRef(0);const [health,setHealth]=useState<Health|null>(null),[paired,setPaired]=useState(false);
 async function connect(value:string){const v=value.trim();if(!/^[a-f0-9]{64}$/.test(v))throw new Error('Informe a chave exibida pelo agente.');const attempt=++epoch.current;const h=await request<Health>(v,'/health');if(attempt!==epoch.current)return;if(!h.version||!h.computer)throw new Error('Resposta local inválida.');key.current=v;setPaired(true);setHealth(h)}
 function disconnect(){epoch.current++;key.current='';setPaired(false);setHealth(null)}
 async function call<T>(path:string,method:'GET'|'POST'='GET'){if(!key.current)throw new Error('Conecte o agente nesta estação.');return request<T>(key.current,path,method)}
 useEffect(()=>{if(!paired)return;let active=true,running=false;const check=async()=>{if(running||!key.current)return;running=true;const stamp=epoch.current;try{const h=await request<Health>(key.current,'/health');if(active&&stamp===epoch.current)setHealth(h)}catch{if(active&&stamp===epoch.current)setHealth(null)}finally{running=false}};const timer=window.setInterval(check,30000);return()=>{active=false;window.clearInterval(timer)}},[paired]);
 return <Context.Provider value={{health,paired,connect,disconnect,call}}>{children}</Context.Provider>
}
