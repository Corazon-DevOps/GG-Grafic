import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {supabase} from './supabase';
import type {Product,Sale} from './pos-model';
type Customer={id:string,name:string,contact:string,date:string};
type Order={id:string,name:string,client:string,status:string};
export type Register={id:string,opened_at:string,opening_amount:number,closed_at:string|null,counted_amount:number|null,expected_amount:number|null};
export type Movement={id:string,register_id:string,kind:'suprimento'|'sangria',amount:number,reason:string,created_at:string};
type Data={products:Product[],sales:Sale[],customers:Customer[],orders:Order[]};
type Kind=keyof Data;
const tables={products:'gg_products',sales:'gg_sales',customers:'gg_customers',orders:'gg_orders'} as const;
const empty:Data={products:[],sales:[],customers:[],orders:[]};
type Cloud={data:Data,uid:string,registers:Register[],movements:Movement[],refreshCash:()=>Promise<void>,write:(kind:Kind,row:Data[Kind][number])=>Promise<void>};
const Context=createContext<Cloud|null>(null);
export function useCloud(){const c=useContext(Context);if(!c)throw new Error('Dados indisponíveis');return c}
async function readAll(table:string,uid:string){const rows:Record<string,unknown>[]=[];for(let start=0;;start+=500){const {data,error}=await supabase.from(table).select('*').eq('owner_id',uid).order('id').range(start,start+499);if(error)throw error;for(const row of data){const {owner_id,...rest}=row;rows.push(rest)}if(data.length<500)break}return rows}
export default function CloudData({uid,children}:{uid:string,children:ReactNode}){
 const [data,setData]=useState<Data>(empty),[registers,setRegisters]=useState<Register[]>([]),[movements,setMovements]=useState<Movement[]>([]),[ready,setReady]=useState(false),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 async function fetchCash(){const [r,m,s]=await Promise.all(['gg_cash_registers','gg_cash_movements','gg_sales'].map(t=>readAll(t,uid)));return {r:(r as Register[]).sort((a,b)=>b.opened_at.localeCompare(a.opened_at)),m:(m as Movement[]).sort((a,b)=>b.created_at.localeCompare(a.created_at)),s:(s as Sale[]).sort((a,b)=>b.date.localeCompare(a.date))}}
 async function refreshCash(){const {r,m,s}=await fetchCash();setRegisters(r);setMovements(m);setData(old=>({...old,sales:s}))}
 useEffect(()=>{let alive=true;setReady(false);setError('');(async()=>{try{const [p,c,o,cash]=await Promise.all([readAll(tables.products,uid),readAll(tables.customers,uid),readAll(tables.orders,uid),fetchCash()]);if(alive){setData({products:p as Product[],sales:cash.s,customers:c as Customer[],orders:o as Order[]});setRegisters(cash.r);setMovements(cash.m);setReady(true)}}catch{if(alive)setError('Não foi possível carregar seus dados. Verifique a conexão e tente novamente.')}})();return()=>{alive=false}},[uid,attempt]);
 async function write(kind:Kind,row:Data[Kind][number]){const q=supabase.from(tables[kind]);const payload={...row,owner_id:uid};const {error}=await (kind==='sales'?q.upsert(payload,{onConflict:'owner_id,id',ignoreDuplicates:true}):q.upsert(payload,{onConflict:'owner_id,id'}));if(error)throw error;const {data:confirmed,error:readError}=await supabase.from(tables[kind]).select('*').eq('owner_id',uid).eq('id',row.id).single();if(readError||!confirmed)throw readError??new Error('Registro não confirmado');const {owner_id,...saved}=confirmed;setData(old=>({...old,[kind]:[saved,...old[kind].filter(x=>x.id!==row.id)]}))}
 if(!ready)return <main className="gg-auth"><section className="gg-auth-form"><h2>Preparando seu espaço</h2>{error?<><p role="alert">{error}</p><button onClick={()=>setAttempt(x=>x+1)}>Tentar novamente</button></>:<p>Carregando seus dados...</p>}</section></main>;
 return <Context.Provider value={{data,uid,registers,movements,refreshCash,write}}>{children}</Context.Provider>
}
