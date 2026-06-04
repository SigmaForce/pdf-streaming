# Streaming Parcial

Este repositório contém o código-fonte, com uma API responsável pelo streaming parcial da resposta e um frontend estático para consumir e exibir os dados conforme eles chegam.

## Como rodar

### Pré-requisitos

- Node.js 18 ou superior.
- npm.
- Navegador web.
- Opcional: extensão Live Server no editor.

### Rodando a API

Entre na pasta da API:

```bash
cd api
```

Instale os pacotes:

```bash
npm install
```

Inicie o servidor:

```bash
npm start
```

ou

```bash
npm run dev
```

A API ficará disponível na porta configurada pelo projeto, por padrão e 3333. Confira a URL exibida no terminal.

### Rodando o frontend

O frontend é estático. Para executar, abra o arquivo principal do frontend, normalmente `index.html`, diretamente em um navegador.

Outra opção é usar a extensão Live Server:

1. Abra a pasta do frontend no editor.
2. Clique com o botão direito no `index.html`.
3. Selecione `Open with Live Server`.

Nesse caso, o navegador abrirá uma URL local semelhante a:

```text
http://127.0.0.1:5500
```

ou:

```text
http://localhost:5500
```

### Fluxo recomendado

Em um terminal, rode a API:

```bash
cd api
npm install
npm start
```

Depois abra o frontend no navegador ou pelo Live Server.

## Explicação técnica

### Como implementei o streaming parcial

A solução usa uma resposta HTTP em modo streaming para enviar pequenos trechos de texto conforme eles ficam disponíveis, em vez de esperar o processamento completo terminar para devolver uma resposta única.

No lado da API, o endpoint responsável pela geração mantém a conexão HTTP aberta e escreve partes da resposta incrementalmente no corpo da requisição. Cada novo trecho produzido é enviado imediatamente ao cliente.

No frontend, a resposta é consumida de forma progressiva. O navegador lê os chunks recebidos, decodifica o conteúdo e atualiza a interface acumulando o texto parcial. Assim, o usuário visualiza a resposta sendo construída em tempo real.

O fluxo geral é:

1. O usuário inicia uma requisição pelo frontend.
2. O frontend chama o endpoint da API.
3. A API começa a enviar chunks assim que há conteúdo disponível.
4. O frontend lê cada chunk recebido.
5. A interface concatena os trechos e renderiza o conteúdo parcial.
6. Ao final do stream, o estado é marcado como concluído.

Essa abordagem reduz a percepção de latência, porque o primeiro conteúdo aparece rapidamente mesmo quando a resposta completa ainda está sendo gerada.

### Limitações da solução

- O stream depende da estabilidade da conexão entre navegador e API.
- Se a conexão cair, a resposta parcial pode ficar incompleta.
- A solução não implementa retomada automática de streams interrompidos.
- O tratamento de erros é simples e pode não diferenciar todos os tipos de falha.
- O cancelamento da geração pode ser limitado, dependendo de como a requisição é interrompida.

### Como evoluiria em produção

Para uma versão de produção, eu evoluiria a solução nos seguintes pontos:

- Padronizar eventos como `message`, `error`, `done` e `metadata`.
- Implementar cancelamento com `AbortController` no frontend e propagação até a API.
- Melhorar a interface para preservar texto parcial em caso de erro.
- Criar testes automatizados para o endpoint de streaming e para o consumo incremental no frontend.
