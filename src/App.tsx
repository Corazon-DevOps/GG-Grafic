import StationSetup from './StationSetup';
import AssistantPro from './AssistantPro';
import WindowsAgent, {useAgent} from './WindowsAgent';
import WindowsPanel from './WindowsPanel';
import Reports from './Reports';
import Quotes from './Quotes';
import Finance from './Finance';
import BrandArt from './BrandArt';
import WorkspacePage from './WorkspacePage';
import PremiumDashboard from './PremiumDashboard';
import POS from './POS';
import {useEffect,useState} from 'react';
import {PanelLeftOpen,ArrowUpRight,ArrowRight,Menu,X,Sun,Moon,Search,Monitor,Printer,Wifi,Cpu,Sparkles,ChevronRight,ChevronLeft,Plug,PanelLeftClose,ShieldCheck,Activity,Command,Clock,Layers,CheckCircle2} from 'lucide-react';
import {modules,quick} from './modules';
import {preview,defaults,load,save,type Run,type Settings,type Provider} from './engine';
function useViewport(){const [size,setSize]=useState({w:innerWidth,h:innerHeight});useEffect(()=>{const f=()=>setSize({w:innerWidth,h:innerHeight});window.addEventListener('resize',f);return()=>window.removeEventListener('resize',f)},[]);return size}
export default function App(){return <WindowsAgent><AppContent/></WindowsAgent>}
function AppContent(){
 const {health,paired}=useAgent();
 const {w,h}=useViewport();const compact=w<900;const tiny=h<360;const mobileScreen=w<760;
 const [page,setPage]=useState(()=>{const id=typeof window==='undefined'?'':window.location.hash.slice(1);return modules.some(m=>m.id===id)?id:'inicio'});
 const [dark,setDark]=useState(()=>load('gg-premium-dark',true));const [collapsed,setCollapsed]=useState(()=>load('gg-sidebar-collapsed',false));const [mobile,setMobile]=useState(false);
 const [accent,setAccent]=useState(()=>load('gg-accent-v2','#60a5fa'));const [profile,setProfile]=useState(false);
 useEffect(()=>{document.documentElement.style.setProperty('--accent-color',accent);save('gg-accent-v2',accent)},[accent]);
 useEffect(()=>save('gg-sidebar-collapsed',collapsed),[collapsed]);
 const [query,setQuery]=useState('');const [command,setCommand]=useState('');const [notice,setNotice]=useState('');
 const [tab,setTab]=useState(0);const [index,setIndex]=useState(0);const [navPage,setNavPage]=useState(0);
 const [settings,setSettings]=useState<Settings>(()=>load('gg-ai-settings',defaults));const [runs,setRuns]=useState<Run[]>(()=>load('gg-runs',[]));
 const [result,setResult]=useState<Run|null>(null);
 useEffect(()=>{const fn=()=>{const id=window.location.hash.slice(1);setPage(modules.some(m=>m.id===id)?id:'inicio');setTab(0);setIndex(0);setNotice('')};window.addEventListener('hashchange',fn);return()=>window.removeEventListener('hashchange',fn)},[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';save('gg-premium-dark',dark)},[dark]);
 useEffect(()=>save('gg-ai-settings',settings),[settings]);useEffect(()=>save('gg-runs',runs),[runs]);
 useEffect(()=>{setIndex(0);setNavPage(0)},[compact,tiny,mobileScreen,h<430,h<480,h<400,w<1050]);
 const current=modules.find(m=>m.id===page)||modules[0];
 const go=(id:string)=>{if(!modules.some(m=>m.id===id))return;window.location.hash=id;setPage(id);setTab(0);setIndex(0);setMobile(false);setProfile(false);setQuery('');setNotice('')};
 const groups=['Workspace','Operação','Serviços','Tecnologia','Sistema'];const navSize=5;
 const navPages=Math.ceil(groups.length/navSize);
 const visibleGroups=groups.slice(Math.min(navPage,navPages-1)*navSize,(Math.min(navPage,navPages-1)+1)*navSize);
 const count=Math.max(1,mobileScreen?(h<480?2:4):w<1050?(h<430?2:4):(h<400?3:6));
 const uniqueItems=runs;
 const filtered=modules.filter(m=>(m.title+' '+(m.tools||[]).join(' ')).toLowerCase().includes(query.toLowerCase()));
 const execute=()=>{if(!command.trim())return;const r=preview(command.trim().slice(0,1200),settings);setResult(r);setRuns(old=>[r,...old].slice(0,50));setTab(1);setIndex(0)};
 const pager=(total:number,size:number)=> total<=Math.max(1,size)?null:<div className="pager"><button aria-label="Anterior" disabled={index===0} onClick={()=>setIndex(i=>Math.max(0,i-1))}><ChevronLeft size={17}/></button><span>{Math.min(index+1,Math.max(1,Math.ceil(total/Math.max(1,size))))} / {Math.max(1,Math.ceil(total/Math.max(1,size)))}</span><button aria-label="Próximo" disabled={(index+1)*Math.max(1,size)>=total} onClick={()=>setIndex(i=>i+1)}><ChevronRight size={17}/></button></div>;
 const tabs=(labels:string[])=> <div className="tabs">{labels.map((t,i)=><button key={t+'|'+i} className={tab===i?'selected':''} onClick={()=>{setTab(i);setIndex(0)}}>{t}</button>)}</div>;
 return <div className={'shell '+(collapsed?'collapsed':'')}>
 {mobile&&<button className="scrim" onClick={()=>setMobile(false)} aria-label="Fechar menu"/>}
 <aside className={mobile?'sidebar open':'sidebar'}>
 <div className="brand"><div className="brandmark"><BrandArt asset="icon" className="brand-image"><>G<span>&</span>G</></BrandArt></div><div className="brandtext"><strong>Gráfica G&G</strong><small>OPERAÇÕES · STUDIO</small></div></div>
 <div className="workspace"><Layers size={18}/><div className="brandtext"><strong>Meu espaço</strong><small>Área de trabalho</small></div></div>
 <nav aria-label="Navegação principal">{visibleGroups.map(g=><section className="nav-group" key={'grupo-'+g}><div className="navlabel">{g==='Workspace'?'Principal':g}</div>{modules.filter(m=>m.group===g).map(m=><button title={m.title} aria-label={m.title} aria-current={current.id===m.id?'page':undefined} className={'navitem '+(current.id===m.id?'active':'')} key={'nav-'+m.id} onClick={()=>go(m.id)}><span className="nav-symbol"><m.icon size={19}/></span><span className="nav-text">{m.title}</span>{current.id===m.id&&<ChevronRight size={14} className="navarrow"/>}</button>)}</section>)}</nav>
 {navPages>1&&<div className="navpager"><button aria-label="Grupo anterior" disabled={navPage===0} onClick={()=>setNavPage(n=>n-1)}><ChevronLeft size={16}/></button><span>{navPage+1}/{navPages}</span><button aria-label="Próximo grupo" disabled={navPage>=navPages-1} onClick={()=>setNavPage(n=>n+1)}><ChevronRight size={16}/></button></div>}
 <button className="sidefoot agent-connect" onClick={()=>go("config")} title="Conectar agente Windows"><div className={"agentdot "+(health?"connected":"")}/><div className="brandtext"><strong>Agente Windows</strong><small>{health?"Conectado":paired?"Sem resposta":"Desconectado"}</small></div></button></aside>
 <main><header><div className="headleft"><button className="iconbtn desktop sidebar-toggle" title={collapsed?"Expandir menu":"Recolher menu"} aria-label={collapsed?"Expandir menu":"Recolher menu"} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen size={20}/>:<PanelLeftClose size={20}/>}</button><button className="iconbtn mobilebtn" aria-label="Abrir menu" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button><span className="breadcrumb">Gráfica G&G <ChevronRight size={14}/> <b>{current.title}</b></span></div><div className="headright"><div className="search"><Search size={16}/><input aria-label="Buscar módulo" placeholder="Buscar ferramenta..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<div className="results">{filtered.slice(0,5).map(m=><button key={'busca-'+m.id} onClick={()=>go(m.id)}>{m.title}</button>)}{!filtered.length&&<small>Nenhum resultado</small>}{filtered.length>5&&<small>Refine a busca</small>}</div>}</div><button className="iconbtn" aria-label="Alternar tema" onClick={()=>setDark(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button><div className="profile-wrap"><button className="avatar" aria-label="Personalizar aparência" aria-expanded={profile} onClick={()=>setProfile(!profile)}>GG</button>{profile&&<><button className="profile-scrim" aria-label="Fechar preferências" onClick={()=>setProfile(false)}/><div className="profile-panel"><div className="profile-heading"><strong>Gráfica G&G</strong><small>Meu espaço de trabalho</small></div><div className="profile-theme"><span>Aparência</span><button className="secondary" onClick={()=>setDark(!dark)}>{dark?'Escuro':'Claro'}</button></div><small>Cor de destaque</small><div className="accent-options">{['#60a5fa','#fb923c','#38bdf8','#818cf8','#a78bfa','#f472b6'].map(c=><button key={c} aria-label={'Selecionar cor '+c} aria-pressed={accent===c} style={{background:c}} onClick={()=>setAccent(c)}>{accent===c&&<CheckCircle2 size={18}/>}</button>)}</div><button className="profile-settings" onClick={()=>go('config')}>Configurações <ChevronRight size={15}/></button></div></>}</div></div></header>
 <div className={"content "+(current.id==='pdv'?'content-pos':current.id==='inicio'?'content-dashboard':['ia','pc','config'].includes(current.id)?'content-specialist':'')}>
 <div className="welcome"><div><div className="eyebrow">{current.id==='inicio'?'CENTRAL DE PRODUTIVIDADE':(current.group==='Workspace'?'Principal':current.group).toUpperCase()}</div><h1>{current.title}</h1><p>{current.desc}</p></div>{current.id==='inicio'?<button className="primary" onClick={()=>go('config')}><Plug size={17}/> <span>Conectar equipamento</span></button>:current.id==='pdv'?null:<current.icon size={30}/>}</div>
 <div className="route-body" key={'route-'+current.id}>
 {current.id==='config'?<StationSetup go={go}/>:['hardware','rede','print'].includes(current.id)?<WindowsPanel key={current.id} id={current.id} go={go}/>:current.id==='pdv'?<POS/>:current.id==='finance'?<Finance/>:current.id==='relatorios'?<Reports/>:current.id==='pedidos'?<Quotes go={go}/>:current.id==='inicio'?<PremiumDashboard go={go}/> 
 :['ia','pc'].includes(current.id)?<AssistantPro initial={current.id==='pc'?'':command} go={go} key={current.id}/>
 :current.id!=='historico'?<WorkspacePage id={current.id} go={go} prepare={s=>{setCommand(s);go('ia')}}/>:<><div className="info"><ShieldCheck size={20}/><div><strong>{current.id==='historico'?'Histórico local':'Módulo em preparação'}</strong><p>{current.id==='historico'?'Somente planos demonstrativos, sem ações reais.':'Nenhuma operação real disponível nesta versão.'}</p></div></div><div className="quickgrid servicegrid">{uniqueItems.slice(index*count,(index+1)*count).map((run)=><article className="modulecard servicecard" key={run.id}><div className="servicehead"><span className="toolicon"><current.icon size={23}/></span><span className="status">Demonstração</span></div><h3>{run.request.slice(0,100)}</h3><p>{current.id==='historico'?'Planejamento salvo neste dispositivo.':'Ferramenta da central de '+current.title.toLowerCase()+'.'}</p><button className="secondary" onClick={()=>{if(current.id==='historico'){setResult(run);go('ia');window.setTimeout(()=>setTab(1),0)}else setNotice('Recurso pendente de integração.')}}>{current.id==='historico'?'Ver plano':'Ver disponibilidade'}</button></article>)}</div>{!uniqueItems.length&&<p className="muted">Nenhum registro.</p>}{pager(uniqueItems.length,count)}{notice&&<p role="status" className="muted">{notice}</p>}</>}
 </div>
 <footer><span>Gráfica G&G · v2.9.1</span><span><Clock size={12}/> Dados sincronizados</span></footer></div></main></div>
}