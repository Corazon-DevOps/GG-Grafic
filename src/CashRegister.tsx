import Toast from './Toast';
import {useState,useRef} from 'react';
import {supabase} from './supabase';
import {useCloud} from './CloudData';
import {cents,money,type Method} from './pos-model';
import {Wallet,ArrowDownLeft,ArrowUpRight,LockKeyhole,RefreshCw,ChevronLeft,ChevronRight} from 'lucide-react';
import './cash.css';
export default function CashRegister(){
 const {registers,movements,data,uid,refreshCash}=useCloud();
 const active=registers.find(r=>!r.closed_at);
 const [mode,setMode]=useState<'suprimento'|'sangria'|'close'>('suprimento');
 const [value,setValue]=useState(''),[reason,setReason]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(0),[selected,setSelected]=useState('');
 const lock=useRef(false);
 const register=active??registers.find(r=>r.id===selected);
 const sales=data.sales.filter(s=>s.register_id===register?.id&&!!register);
 const ms=movements.filter(m=>m.register_id===register?.id&&!!register);
 const methods=(['Dinheiro','Pix','Débito','Crédito'] as Method[]).map(m=>({m,total:sales.filter(s=>s.method===m).reduce((n,s)=>n+s.total,0)}));
 const expected=(register?.opening_amount??0)+methods[0].total+ms.reduce((n,m)=>n+(m.kind==='suprimento'?m.amount:-m.amount),0);
 const amount=cents(value);
 async function submit(){
 if(lock.current||amount===null||active&&mode!=='close'&&(amount===0||!reason.trim()))return;
 if(active&&mode==='sangria'&&amount>expected){setMessage('O valor supera o saldo em dinheiro.');return}
 if(active&&mode==='close'&&!window.confirm('Confirma o fechamento com o dinheiro contado de '+money(amount)+'?'))return;
 lock.current=true;setBusy(true);setMessage('');
 try{
 let result;
 if(!active)result=await supabase.from('gg_cash_registers').insert({owner_id:uid,opening_amount:amount}).select('id').single();
 else if(mode==='close')result=await supabase.from('gg_cash_registers').update({closed_at:new Date().toISOString(),counted_amount:amount,expected_amount:expected}).eq('owner_id',uid).eq('id',active.id).is('closed_at',null).select('id').single();
 else result=await supabase.from('gg_cash_movements').insert({owner_id:uid,register_id:active.id,kind:mode,amount,reason:reason.trim()}).select('id').single();
 if(result.error)throw result.error;
 setMessage('Operação realizada com sucesso.');setValue('');setReason('');setSelected(active?.id??'');
 try{await refreshCash()}catch{setMessage('Operação registrada. Atualize a consulta antes de continuar.')}
 }catch(e){setMessage('Não foi possível confirmar a operação. Atualize a consulta antes de repetir.')}finally{lock.current=false;setBusy(false)}
 }
 const history=registers.filter(r=>!!r.closed_at);const pages=Math.max(1,Math.ceil(history.length/4));const current=Math.min(page,pages-1);
 return <div className="cash-workspace">
 <header className="cash-heading"><div><span className="cash-kicker">CONTROLE OPERACIONAL</span><h2><Wallet size={23}/> Gestão de caixa</h2><small>{active?'Caixa aberto desde '+new Date(active.opened_at).toLocaleString('pt-BR'):'Nenhum caixa aberto'}</small></div><button className="secondary" disabled={busy} onClick={async()=>{try{await refreshCash();setMessage('Consulta atualizada.')}catch{setMessage('Não foi possível atualizar os dados.')}}}><RefreshCw size={16}/> Atualizar</button></header>
 <div className="cash-grid"><section className="cash-card cash-balance"><small>DINHEIRO ESPERADO {register?.closed_at?'NO FECHAMENTO':''}</small><strong>{register?money(register.expected_amount??expected):'—'}</strong><span>{register?'Saldo inicial: '+money(register.opening_amount):'Abra o caixa para iniciar as vendas'}</span><div className="cash-methods">{methods.map(m=><div key={m.m}><small>{m.m}</small><b>{money(m.total)}</b></div>)}</div>{register?.closed_at&&<p>Conferido: {money(register.counted_amount??0)} · Diferença: {money((register.counted_amount??0)-(register.expected_amount??0))}</p>}</section>
 <section className="cash-card"><h3>{active?'Movimentar caixa':'Abrir caixa'}</h3>{active&&<div className="cash-switch">{([{id:'suprimento',label:'Suprimento',Icon:ArrowDownLeft},{id:'sangria',label:'Sangria',Icon:ArrowUpRight},{id:'close',label:'Fechar',Icon:LockKeyhole}] as const).map(x=><button key={x.id} className={mode===x.id?'selected':''} disabled={busy} onClick={()=>{setMode(x.id);setValue('');setReason('')}}><x.Icon size={15}/>{x.label}</button>)}</div>}
 <form onSubmit={e=>{e.preventDefault();void submit()}}><label>{!active?'Saldo inicial em dinheiro':mode==='close'?'Dinheiro contado no caixa':'Valor da movimentação'} (R$)<input required inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)} placeholder="0,00" disabled={busy}/></label>{active&&mode!=='close'&&<label>Justificativa<input required maxLength={300} value={reason} onChange={e=>setReason(e.target.value)} disabled={busy}/></label>}{active&&mode==='close'&&amount!==null&&<small>Diferença prevista: {money(amount-expected)}</small>}<button className="primary" disabled={busy||amount===null||!!active&&mode!=='close'&&(amount===0||!reason.trim())}>{busy?'Registrando...':!active?'Abrir caixa':mode==='close'?'Confirmar fechamento':'Registrar '+mode}</button></form></section></div>
 <div className="cash-grid"><section className="cash-card"><h3>Movimentações {register?'do caixa':''}</h3><div className="cash-list">{ms.slice(0,4).map(m=><article key={m.id}><div><strong>{m.kind==='suprimento'?'Suprimento':'Sangria'}</strong><small>{m.reason} · {new Date(m.created_at).toLocaleString('pt-BR')}</small></div><b>{m.kind==='sangria'?'-':'+'}{money(m.amount)}</b></article>)}{!ms.length&&<small>Nenhuma movimentação registrada.</small>}{ms.length>4&&<small>Últimas 4 de {ms.length} movimentações.</small>}</div></section>
 <section className="cash-card"><h3>Histórico de fechamentos</h3><div className="cash-list">{history.slice(current*4,current*4+4).map(r=><button key={r.id} className="cash-history-row" disabled={!!active} onClick={()=>setSelected(r.id)}><div><strong>{new Date(r.closed_at!).toLocaleString('pt-BR')}</strong><small>Conferido {money(r.counted_amount??0)}</small></div><b>{money((r.counted_amount??0)-(r.expected_amount??0))}</b></button>)}{!history.length&&<small>Nenhum caixa fechado.</small>}</div>{pages>1&&<div className="pos-pager"><button disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={16}/></button><span>{current+1}/{pages}</span><button disabled={current+1>=pages} onClick={()=>setPage(current+1)}><ChevronRight size={16}/></button></div>}</section></div>
 {message&&<Toast message={message} tone={message.startsWith('Operação registrada')||message.startsWith('Consulta atualizada')?'success':'error'} onClose={()=>setMessage('')}/>}</div>
}
