import CloudData from './CloudData';
import {useEffect,useState,type ReactNode,type FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {supabase} from './supabase';
import {LogIn,ShieldCheck,LogOut} from 'lucide-react';
import './auth.css';
export default function AuthGate({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null);
 const [ready,setReady]=useState(false);
 const [access,setAccess]=useState<'checking'|'allowed'|'denied'|'error'>('checking');
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{let alive=true;const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{if(alive){setSession(s);setReady(true)}});supabase.auth.getSession().then(({data,error})=>{if(alive){setSession(data.session);setReady(true);if(error)setError('Não foi possível recuperar a sessão.')}});return()=>{alive=false;subscription.unsubscribe()}},[]);
 const uid=session?.user.id;
 useEffect(()=>{let alive=true;setAccess('checking');if(uid)supabase.from('gg_members').select('user_id').eq('user_id',uid).maybeSingle().then(({data,error})=>{if(alive)setAccess(error?'error':data?'allowed':'denied')});return()=>{alive=false}},[uid]);
 async function login(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)setError('Não foi possível entrar. Confira suas credenciais e a conexão.');else setPassword('')}catch{setError('Falha de conexão. Tente novamente.')}finally{setBusy(false)}}
 async function logout(){const {error}=await supabase.auth.signOut();if(error)setError('Não foi possível encerrar a sessão.');}
 if(ready&&session&&access==='allowed')return <><CloudData key={uid} uid={session.user.id}>{children}</CloudData><button className="gg-logout" onClick={logout} title="Sair da conta" aria-label="Sair da conta"><LogOut size={17}/></button>{error&&<div className="gg-auth-toast" role="alert">{error}</div>}</>;
 return <main className="gg-auth"><section className="gg-auth-brand"><img src="/brand/icon.webp" alt="Gráfica G&G"/><span>GRÁFICA G&G · STUDIO</span><h1>Sua operação.<br/>Em um só lugar.</h1><p>Gestão comercial e produção gráfica.</p><img className="gg-auth-art" src="/brand/printer.webp" alt="" /></section><section className="gg-auth-form"><ShieldCheck size={30}/><h2>Acesso seguro</h2>{!ready||session&&access==='checking'?<p>Verificando sessão...</p>:session?<><p role="alert">{access==='error'?'Não foi possível verificar a autorização. Tente novamente ou entre em contato com o suporte.':'Esta conta ainda não foi autorizada para acessar a gráfica.'}</p><button onClick={logout}>Sair</button></>:<form onSubmit={login}><label>E-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} type="submit"><LogIn size={18}/>{busy?'Entrando...':'Entrar no workspace'}</button></form>}{error&&<p role="alert">{error}</p>}<small>Somente contas autorizadas. Dados comerciais protegidos por conta.</small></section></main>
}
