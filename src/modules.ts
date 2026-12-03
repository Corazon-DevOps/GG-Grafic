import {ChartNoAxesCombined, Globe, ShoppingCart, LayoutDashboard, Sparkles, MonitorCog, Cpu, Wifi, Printer, Palette, Wallet, Users, ClipboardList, Workflow, History, Settings, HardDrive, ShieldCheck, Zap, FileImage, ScanLine} from 'lucide-react';
export const modules = [
 {id:'inicio',title:'Visão geral',group:'Workspace',icon:LayoutDashboard,desc:'Central de operações'},
 {id:'pdv',title:'PDV · Caixa',group:'Operação',icon:ShoppingCart,desc:'Vendas de balcão e serviços gráficos'},
 {id:'ia',title:'Assistente IA',group:'Workspace',icon:Sparkles,desc:'Claude e DeepSeek',tools:['Configuração de provedores','Diagnóstico assistido','Consumo de tokens']},
 {id:'pc',title:'Manutenção do PC',group:'Tecnologia',icon:MonitorCog,desc:'Limpeza e saúde do Windows',tools:['Diagnóstico completo','Limpeza básica','Limpeza profunda','Liberar espaço','Reparar arquivos do sistema']},
 {id:'hardware',title:'Hardware e desempenho',group:'Tecnologia',icon:Cpu,desc:'Monitoramento de recursos',tools:['Processos ativos','Uso de CPU e memória','Otimizar inicialização']},
 {id:'rede',title:'Rede e Wi-Fi',group:'Tecnologia',icon:Wifi,desc:'Conectividade e diagnóstico',tools:['Diagnosticar Wi-Fi','Testar DNS','Analisar latência']},
 {id:'print',title:'Impressoras',group:'Tecnologia',icon:Printer,desc:'Central de impressão',tools:['Descobrir impressoras','Fila de impressão','Diagnóstico de drivers']},
 {id:'studio',title:'Utilitários gráficos',group:'Serviços',icon:Palette,desc:'Preparação de arquivos e produção',tools:['Conversão de arquivos','Cálculo de DPI','Montagem de folha A4','Sangria e dimensões']},
 {id:'digital',title:'Serviços digitais',group:'Serviços',icon:Globe,desc:'Atendimento e serviços pela internet',tools:['Segunda via de boleto','Pesquisa na internet','Cadastro em sites e aplicativos','Auxílio na abertura de conta','Emissão de comprovantes','Agendamentos online']},
 {id:'finance',title:'Central financeira',group:'Operação',icon:Wallet,desc:'Controle financeiro',tools:['Contas a pagar','Contas a receber','Despesas e receitas']},
 {id:'relatorios',title:'Relatórios gerenciais',group:'Operação',icon:ChartNoAxesCombined,desc:'Indicadores e análise por período'},
 {id:'clientes',title:'Clientes',group:'Operação',icon:Users,desc:'Relacionamento comercial',tools:['Cadastro de clientes']},
 {id:'pedidos',title:'Pedidos e orçamentos',group:'Operação',icon:ClipboardList,desc:'Gestão de produção',tools:['Novo orçamento','Pedidos em andamento']},
 {id:'auto',title:'Automações',group:'Sistema',icon:Workflow,desc:'Rotinas autorizadas',tools:['Agendar manutenção']},
 {id:'historico',title:'Histórico de atividades',group:'Sistema',icon:History,desc:'Auditoria de operações',tools:['Consultar registros']},
 {id:'config',title:'Configurações',group:'Sistema',icon:Settings,desc:'Preferências e integrações',tools:['Conectar agente Windows','Supabase externo','Provedores de IA']}
];
export const quick = [{title:'Limpeza básica',icon:ShieldCheck,target:'pc',desc:'Arquivos temporários'},{title:'Limpeza profunda',icon:HardDrive,target:'pc',desc:'Análise de armazenamento'},{title:'Otimizar desempenho',icon:Zap,target:'hardware',desc:'Recursos do Windows'},{title:'Diagnosticar Wi-Fi',icon:Wifi,target:'rede',desc:'Qualidade da conexão'},{title:'Preparar impressão',icon:FileImage,target:'studio',desc:'Arquivos para produção'},{title:'Consultar boletos',icon:ScanLine,target:'digital',desc:'Atendimento digital'}];