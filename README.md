# Santo Terço

Oratório digital para rezar o Santo Terço: terço interativo conta por conta, orações completas na forma usada pela Igreja no Brasil, mistérios do dia com leitura e meditação, música contemplativa gerada no navegador, modo noturno, tela limpa, pausa e retomada, intenções, diário de oração, calendário dos mistérios, história do Rosário e guia para iniciantes.

Endereço: https://lucassilvapenninck-hash.github.io/santo-terco/

## Estrutura

- `index.html`: o site inteiro (HTML, CSS e JavaScript, sem etapa de compilação).
- `sw.js` e `manifest.webmanifest`: instalação no celular e funcionamento offline.
- `icons/`: ícones e imagem de compartilhamento.

Os dados de cada pessoa (progresso, intenções, histórico, preferências) ficam só no navegador dela, em `localStorage`, com chaves `terco.*`.

## Publicar uma nova versão

Envie as mudanças para o ramo `main`; o GitHub Pages publica em cerca de um minuto. Ao mudar arquivos, aumente a versão `V` em `sw.js` para que os aparelhos baixem a versão nova.
