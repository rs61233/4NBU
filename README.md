# 4NBU Play

Site de salas de voz, chat e compartilhamento de tela.

## Rodar no PC
1. Instale Node.js 18+.
2. Abra o terminal nesta pasta.
3. Rode `npm install`.
4. Rode `npm start`.
5. Abra `http://localhost:3000`.

## Importante
O projeto já usa WebRTC para compartilhamento de tela e WebSocket para sinalização.
Para colocar na internet, hospede o servidor em um serviço que aceite Node.js/WebSocket e use HTTPS. Em produção, também é recomendado adicionar autenticação, banco de dados e um servidor TURN para conexões mais difíceis.

## Dono
A interface identifica o proprietário como **4NBU**. Para transformar isso em uma conta de dono real, o próximo passo é adicionar login, banco de dados e permissões de administrador.
