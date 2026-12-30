# Athon — diário de treino (PWA offline-first)

App web instalável (PWA): treinos, cargas, descanso, calendário, esportes, água, perfil com IMC, PDF e **corrida com GPS**. Funciona sem internet depois da primeira abertura.

## Estrutura

```
index.html              app completo (HTML + CSS + JS)
sw.js                   service worker (cache offline + botão "Atualizar")
manifest.webmanifest    instalação na tela inicial
icons/                  logo e ícones
vendor/leaflet/         Leaflet 1.9.4 (mapa), local para funcionar offline
vendor/nosleep.mp4      vídeo mudo de 3 s: mantém a tela acesa em iPhones sem Wake Lock
```

## Novidades da 1.11

- **Ligação com o Orbi** (Ajustes → Ligar ao Orbi): cole o endereço e o código que o Orbi copia em Aplicativo → Ligar o Athon.
  - O Athon entrega um resumo cifrado (treinos, esportes, corridas, maiores cargas, meta e água do dia), que aparece na aba Treino e no calendário do Orbi.
  - O peso só vai se a pessoa ligar essa opção. GPS, medidas e alimentação não vão.
  - O Athon não recebe nada do Orbi. O código fica fora do backup.

## Novidades da 1.8

- **Nutrição (aba Hoje, logo abaixo da Água):** “Organize sua alimentação em torno dos seus treinos”.
  - refeições com horário, dias, alimentos, quantidades e observações, ligadas ao pré ou ao pós-treino;
  - marcar a refeição como feita e registrar refeições extras;
  - constância em 7 e 30 dias, por refeição e nos dias com e sem treino;
  - lista de compras gerada pelo plano, com itens manuais, carrinho e cópia;
  - lembretes de refeição, de pré-treino e de pós-treino;
  - seção no PDF e observações no Athon Intelligence.
  
  Não calcula calorias nem prescreve dieta. Os dados ficam em `S.nutrition` (`meals`, `logs`, `extras`, `shopping`, `settings`).
- **Avisos com o app fechado (Web Push):** o app calcula os lembretes das próximas 48 h e envia a um servidor próprio no Cloudflare Workers (pasta `athon-push`, guia em `athon-push/GUIA.md`), que dispara cada um no horário.
  - Sem o servidor, tudo continua funcionando como antes, com os avisos aparecendo só com o app aberto.
  - O Service Worker recebe o push (`push`) e mostra a notificação.
  - O app não repete o que o servidor já entregou (`S.push.sched` e `S.notifSent`).

## Novidades da 1.7

- **Dashboard (aba Hoje)**
  - meta semanal de dias ativos e indicadores do período (semana, mês, 3 meses, 6 meses, ano): horas, treinos, dias ativos, km e corridas, séries e sequência;
  - comparação com o período anterior;
  - gráficos de atividades por modalidade, frequência (mapa de calor), distância por mês, evolução das cargas, peso corporal e distribuição por modalidade;
  - lista de atividades recentes.
  
  Tudo é calculado com os registros. Sem dados, aparecem mensagens orientando o que registrar.
- **Athon Intelligence** (`exerciseStats`, `groupSets`, `buildInsights`, `buildRecs`)
  - por exercício: recordes, 1RM estimada (Epley), evolução, status (evoluindo, estável, estagnado, em queda) e volume;
  - séries por grupo muscular (exercícios que trabalham o grupo como secundário contam meia série);
  - análise do esforço (RPE);
  - observações com os números que as justificam e sugestões cautelosas, que **nunca** alteram cargas sozinhas.
- **Esforço (RPE 1–10) por série:** ao marcar a série no treino, aparece a escala. Toque no número da série para mudar. O valor fica salvo em `logs[].exercises[].sets[].rpe`.
- **Biblioteca de exercícios** (Treinos → Biblioteca)
  - 76 exercícios em 11 categorias, cada um com músculos principal e secundários, equipamento, categoria, passo a passo, postura, erros comuns e mapa anatômico (frente e costas);
  - busca, filtros por grupo e equipamento, favoritos e exercícios próprios (`S.customEx`);
  - no editor de treino: **“+ Da biblioteca”** (escolhe vários de uma vez e preenche séries, repetições, descanso e grupo). Digitar um nome da biblioteca também liga o exercício a ela.
- **Notificações personalizadas** (Ajustes → Notificações): treino do dia, esporte (antes do horário), sequência em risco, meta semanal, recordes, cada km da corrida e resumo da semana.
  - Usam o nome e o tratamento Ele/Ela.
  - Cada uma pode ser ligada e desligada, e algumas têm horário.
  - Nenhum aviso se repete no mesmo dia (`S.notifSent`).

### Dados (prontos para sincronizar no futuro)
Todos os registros novos têm `id`. Exercícios de treino e de histórico guardam `libId` (id fixo da biblioteca) e `group`.
- `S.customEx`: exercícios próprios, com `createdAt` e `updatedAt`.
- `S.favEx`: ids dos favoritos.
- `S.settings`: `weeklyGoal`, `dashPeriod`, `treinosView` e `notif`.

Treinos antigos sem `libId` são reconhecidos pelo nome ou por palavra-chave (`exGroupOf`).

### Limitações
- **Widgets na tela inicial e Live Activities não existem em PWA** (exigem app nativo). Por isso foram substituídos pelas notificações.
- No iPhone, as notificações de um PWA exigem o **app instalado na tela inicial (iOS 16.4+)** e só são disparadas com o Athon aberto ou recém-minimizado, porque não há servidor de push. Avisos que vencem com o app fechado aparecem ao abrir.
- As ilustrações são mapas anatômicos dos músculos trabalhados, e não animações do movimento: assim nunca mostram uma execução errada.

## Corrida no PWA (como funciona e o limite do iPhone)

- O GPS usa a Geolocation API com precisão máxima. Os pontos são filtrados:
  - precisão pior que 25 m é descartada;
  - saltos acima de 45 km/h são descartados;
  - o ruído do GPS parado é ignorado.

  Cada ponto aceito vai para o **IndexedDB**. Se a página fechar no meio da corrida, ela aparece como “Corrida interrompida”, para retomar ou salvar.
- **Limite do iOS:** em apps da web, o iPhone **pausa o GPS quando a tela bloqueia ou quando você troca de app**. Por isso:
  - **Modo bolso:** a tela fica preta, travada contra toques e acesa (Wake Lock, ou o vídeo mudo como reserva). O GPS continua com o celular no bolso. Para sair, segure 2 s.
  - **Trechos sem sinal:** quando passam mais de 20 s sem GPS (tela bloqueada, outro app), o próximo ponto é ligado em linha reta, a distância é somada e o trecho aparece **tracejado** como “estimado” no resumo.
- O mapa usa CARTO/OpenStreetMap quando há internet. Sem internet, a linha do percurso aparece sobre uma grade.

## Publicar

Envie a pasta para uma hospedagem HTTPS (Vercel, Netlify ou GitHub Pages). A cada versão, troque `CACHE` em `sw.js` (ex.: `athon-v1.6.2`) para os celulares receberem o aviso **“Atualizar”**.

## Licenças

- Leaflet: licença BSD-2 (`vendor/leaflet/LICENSE`).
- Mapa: © OpenStreetMap contributors © CARTO (uso não comercial).
