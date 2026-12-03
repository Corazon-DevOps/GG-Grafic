import {createContext,useContext,useEffect,useState,useRef,type ReactNode} from 'react';
import {supabase} from './supabase';
import {products,type Product,type Sale} from './pos-model';
import {load} from './engine';
type Customer={id:string,name:string,contact:string,date:string};
type Order={id:string,name:string,client:string,status:string};
type Data={products:Product[],sales:Sale[],customers:Customer[],orders:Order[]};
type Kind=keyof Data;
const tables={products:'gg_products',sales:'gg_sales',customers:'gg_customers',orders:'gg_orders'} as const;
const empty:Data={products:[],sales:[],customers:[],orders:[]};
type Cloud={data:Data,write:(kind:Kind,row:Data[Kind][number])=>Promise<void>};
const Context=createContext<Cloud|null>(null);
export function useCloud(){const c=useContext(Context);if(!c)throw new Error('Banco indisponível');return c}
async function readAll(kind:Kind,uid:string){const rows:unknown[]=[];for(let start=0;;start+=500){const {data,error}=await supabase.from(tables[kind]).select('*').eq('owner_id',uid).order('id').range(start,start+499);if(error)throw error;rows.push(...data);if(data.length<500)break}return rows.map(row=>{const {owner_id,...rest}=row as Record<string,unknown>;return rest})}
async function insertMissing(kind:Kind,uid:string,rows:Data[Kind]){for(let i=0;i<rows.length;i+=100){const {error}=await supabase.from(tables[kind]).upsert(rows.slice(i,i+100).map(x=>({...x,owner_id:uid})),{onConflict:'owner_id,id',ignoreDuplicates:true});if(error)throw error}}
export default function CloudData({uid,children}:{uid:string,children:ReactNode}){
 const [data,setData]=useState<Data>(empty),[ready,setReady]=useState(false),[error,setError]=useState(''),[attempt,setAttempt]=useState(0),[busy,setBusy]=useState(false);
 const [local]=useState<Data>(()=>({products:load('gg-pos-products-v1',[]),sales:load('gg-pos-sales-v1',[]),customers:load('gg-customers-v1',[]),orders:load('gg-orders-v1',[])}));
 const [imported,setImported]=useState(()=>localStorage.getItem('gg-cloud-import-'+uid)==='yes');const [skip,setSkip]=useState(false);const lock=useRef(false);
 async function fetchData(){const [p,s,c,o]=await Promise.all((Object.keys(tables) as Kind[]).map(k=>readAll(k,uid)));return {products:p as Product[],sales:(s as Sale[]).sort((a,b)=>b.date.localeCompare(a.date)),customers:c as Customer[],orders:o as Order[]}}
 useEffect(()=>{let alive=true;setReady(false);setError('');(async()=>{try{let d=await fetchData();if(!d.products.length){await insertMissing('products',uid,products);d=await fetchData()}if(alive){setData(d);setReady(true)}}catch{if(alive)setError('Não foi possível carregar o banco. Confira a migration e a conexão.')}})();return()=>{alive=false}},[uid,attempt]);
 async function write(kind:Kind,row:Data[Kind][number]){const q=supabase.from(tables[kind]);const payload={...row,owner_id:uid};const {error}=await (kind==='sales'?q.upsert(payload,{onConflict:'owner_id,id',ignoreDuplicates:true}):q.upsert(payload,{onConflict:'owner_id,id'}));if(error)throw error;setData(old=>({...old,[kind]:[row,...old[kind].filter(x=>x.id!==row.id)]}))}
 async function migrate(){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{for(const k of Object.keys(tables) as Kind[]){if(k==='products'){for(const row of local.products){const {error}=await supabase.from(tables.products).upsert({...row,owner_id:uid},{onConflict:'owner_id,id'});if(error)throw error}}else await insertMissing(k,uid,local[k])}setData(await fetchData());localStorage.setItem('gg-cloud-import-'+uid,'yes');setImported(true)}catch{setError('Importação incompleta. Os dados locais foram preservados. Tente novamente.')}finally{lock.current=false;setBusy(false)}}
 const hasLocal=Object.values(local).some(v=>v.length);
 if(!ready||hasLocal&&!imported&&!skip)return <main className="gg-auth"><section className="gg-auth-form"><h2>{ready?'Importar dados deste computador':'Conectando ao banco'}</h2>{ready?<><p>Produtos: {local.products.length} · Vendas: {local.sales.length} · Clientes: {local.customers.length} · Pedidos: {local.orders.length}</p><p>Importar para esta conta? Produtos com o mesmo ID serão atualizados. Vendas existentes não serão duplicadas. Os arquivos locais serão preservados.</p><button disabled={busy} onClick={migrate}>{busy?'Importando...':'Importar registros locais'}</button><button disabled={busy} onClick={()=>setSkip(true)}>Continuar sem importar</button></>:error?<button onClick={()=>setAttempt(x=>x+1)}>Tentar novamente</button>:<p>Carregando registros...</p>}{error&&<p role="alert">{error}</p>}</section></main>;
 return <Context.Provider value={{data,write}}>{children}</Context.Provider>
}
