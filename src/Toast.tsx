import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle2,AlertCircle,Info,X} from 'lucide-react';
import './toast.css';
export default function Toast({message,tone='success',onClose}:{message:string,tone?:'success'|'error'|'info',onClose:()=>void}){
 const close=useRef(onClose);close.current=onClose;const duration=tone==='error'?6000:3800;
 useEffect(()=>{const id=window.setTimeout(()=>close.current(),duration);return()=>window.clearTimeout(id)},[message,duration]);
 const Icon=tone==='success'?CheckCircle2:tone==='error'?AlertCircle:Info;
 return createPortal(<div className={'gg-toast gg-toast-'+tone} role={tone==='error'?'alert':'status'} style={{'--toast-duration':duration+'ms'} as React.CSSProperties}><span className="gg-toast-icon"><Icon size={21}/></span><div className="gg-toast-copy"><strong>{tone==='success'?'Tudo certo':tone==='error'?'Atenção':'Informação'}</strong><span>{message}</span></div><button type="button" onClick={onClose} aria-label="Fechar notificação"><X size={17}/></button><div className="gg-toast-progress"/></div>,document.body);
}