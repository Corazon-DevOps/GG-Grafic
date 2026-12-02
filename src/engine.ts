export type Provider='auto'|'deepseek'|'claude';
export type Settings={provider:Provider,maxSteps:number,maxTokens:number};
export type Run={id:string,request:string,provider:Exclude<Provider,'auto'>,steps:string[],status:'concluido'|'limitado'|'sem_rota',createdAt:string,estimatedTokens:number};
export const defaults:Settings={provider:'auto',maxSteps:4,maxTokens:2000};
export const routes=[
 {pattern:/impressor|cartucho|impressão|impressao/i,steps:['Identificar impressoras e portas','Consultar estado da fila','Apresentar diagnóstico e ações autorizáveis']},
 {pattern:/wifi|wi-fi|internet|rede|dns/i,steps:['Inspecionar adaptadores e sinal','Verificar conectividade e DNS','Apresentar recomendações de rede']},
 {pattern:/limp|disco|temporário|temporario/i,steps:['Inventariar arquivos temporários','Estimar espaço recuperável','Solicitar aprovação antes de excluir']},
 {pattern:/lento|desempenho|memória|memoria|cpu|hardware/i,steps:['Consultar CPU, memória e disco','Identificar processos de maior consumo','Apresentar recomendações seguras']},
 {pattern:/boleto|pagamento|financeir/i,steps:['Verificar integração financeira autorizada','Apresentar dados para conferência','Solicitar aprovação antes de pagar']},
 {pattern:/pdf|dpi|imagem|gráfic|grafic|orçamento/i,steps:['Identificar requisitos do arquivo ou serviço','Selecionar ferramenta gráfica','Apresentar plano de produção']}
];
export function preview(request:string,settings:Settings):Run{
 const route=routes.find(r=>r.pattern.test(request));
 const provider=settings.provider==='auto'?(request.length>180||/complex|completo|profund/i.test(request)?'claude':'deepseek'):settings.provider;
 const steps=route?.steps||['Solicitar detalhes suficientes para identificar a ferramenta'];
 const allowed=Math.min(settings.maxSteps,Math.floor((settings.maxTokens-100)/160));
 const selected=steps.slice(0,Math.max(0,allowed));
 return {id:crypto.randomUUID(),request,provider,steps:selected,status:!route?'sem_rota':selected.length<steps.length?'limitado':'concluido',createdAt:new Date().toISOString(),estimatedTokens:100+selected.length*160};
}
export function load<T>(key:string,fallback:T):T{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T:fallback}catch{return fallback}}
export function save(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{/* storage may be unavailable */}}
