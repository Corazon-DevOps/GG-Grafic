# Agente Windows G&G 2.8.0
Requer Windows 10/11 e Windows PowerShell 5.1. O agente roda apenas na conta Windows atual e escuta exclusivamente 127.0.0.1:17828. Não execute como administrador.

1. Sincronize o projeto no Cora Edit.
2. Na pasta windows-agent, clique com o botão direito em GG-Agent.ps1 e escolha Executar com PowerShell (ou abra PowerShell nessa pasta e execute .\GG-Agent.ps1 conforme a política de execução da sua estação). Não altere a política global.
3. Copie a chave de pareamento exibida e mantenha a janela aberta.
4. Abra Configurações no GG-Grafic e cole a chave. Use a mesma estação Windows.
5. Por padrão são permitidas as origens localhost e 127.0.0.1 nas portas 5173 e 4173. Se o Cora Edit utilizar outra origem, adicione a origem exata (protocolo, host e porta, sem caminho) ao arquivo %LOCALAPPDATA%\GG-Grafic\allowed-origins.txt, uma por linha, e reinicie o agente. Autorize apenas a origem confiável do seu próprio aplicativo. Não use curingas.
6. Permita acesso à rede local no navegador se solicitado. Caso o navegador bloqueie chamadas locais, use a prévia HTTP localhost do Vite.
7. Para encerrar, pressione Ctrl+C. Para revogar a chave, encerre o agente, apague agent-token.txt na pasta local indicada e reinicie; será gerada outra chave.

A chave fica no arquivo local da conta Windows e na memória da aba do aplicativo. Nunca é enviada ao Supabase. Não compartilhe a chave. Não há execução de comandos arbitrários, acesso remoto, elevação de privilégios, instalação de drivers ou envio automático de documentos à impressora. A limpeza limita-se a arquivos comuns diretamente na pasta TEMP do usuário, com mais de sete dias, e exige confirmação nativa no Windows. Não limpa subpastas, registro, sistema ou arquivos pessoais fora do TEMP. Arquivos bloqueados podem ser ignorados. A fila de impressão é somente leitura. A impressão usa o diálogo normal do navegador. Níveis de tinta dependem do fabricante e não são inferidos. Código não assinado: revise antes de executar. Teste em uma estação não crítica.
