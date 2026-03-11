# Viatura Check - Guia de Configuração e Deploy

Sistema de checklist operacional para frotas de emergência, otimizado para celulares e impressão.

## 📥 Como Baixar o Projeto

### Opção 1: Pela Interface (Recomendado)
Procure no canto superior direito da tela do Firebase Studio por um ícone de **Download** (nuvem com seta para baixo) ou um botão chamado **"Export"**. Isso baixará o `project.zip` diretamente.

### Opção 2: Pelo Terminal
Se você estiver no terminal do Firebase Studio, pode rodar o seguinte comando para criar um arquivo zip:
```bash
zip -r projeto-completo.zip . -x "node_modules/*" ".next/*" ".git/*"
```
Após rodar esse comando, o arquivo `projeto-completo.zip` aparecerá na lista de arquivos à esquerda. Clique com o botão direito nele e selecione **"Download"**.

## 🚀 Como colocar no ar (Deploy Grátis na Vercel)

A Vercel é a forma mais rápida de colocar seu app no ar sem precisar de cartão de crédito.

### 1. Suba seu código para o GitHub
- Extraia o arquivo `.zip` em uma pasta no seu computador.
- Acesse [github.com](https://github.com/) e crie um novo repositório (pode ser privado).
- Clique em **"uploading an existing file"**.
- Arraste todos os arquivos da pasta extraída para dentro do GitHub (não arraste a pasta `node_modules`).
- Clique em **"Commit changes"**.

### 2. Conecte à Vercel
- Acesse [vercel.com](https://vercel.com/) e crie uma conta (use seu GitHub).
- Clique em **"Add New" > "Project"**.
- Importe o repositório que você criou.
- Clique em **"Deploy"**. A Vercel vai configurar tudo automaticamente usando o arquivo `src/firebase/config.ts` que já criamos.

### 3. Ativando o Banco de Dados
Seu app já tem as chaves. Você só precisa garantir que o serviço está "ligado" no [Console do Firebase](https://console.firebase.google.com/):
- **Firestore**: Vá em "Build > Firestore Database" e clique em **"Criar Banco de Dados"**.
- **Autenticação**: Vá em "Build > Authentication" e ative o método **"Anônimo" (Anonymous)**.

---

## 💰 Custos e Cobrança
- **Hospedagem (Vercel)**: Gratuita para sempre no plano Hobby.
- **Banco de Dados (Firestore)**: Gratuito até 50.000 leituras/dia.
- **Resumo**: O custo operacional deste app é **ZERO**.

---

## 🔐 Segurança e Senhas
- **Senha de Exclusão**: Para apagar um registro no histórico, a senha padrão é `cora`.
