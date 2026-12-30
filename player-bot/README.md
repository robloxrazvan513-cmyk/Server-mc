# HunterNetwork_Bot – bot Minecraft real

Acesta este un client Minecraft Java separat, bazat pe Mineflayer. Nu este plugin Paper si NU se copiaza in folderul `plugins`.

## Configurare
1. Instaleaza Node.js 20 sau mai nou pe un calculator/VPS/serviciu care poate rula permanent procese Node.js.
2. In acest folder ruleaza `npm install`.
3. Copiaza `.env.example` in `.env`.
4. Completeaza hostul, portul si parola contului botului in `.env`. Nu publica fisierul `.env`.
5. Ruleaza `npm start`.

## nLogin
- Creeaza/inregistreaza contul `HunterNetwork_Bot` pe server prin metoda normala permisa de server.
- Botul asteapta un mesaj explicit de autentificare si trimite `/login PAROLA`.
- `NLOGIN_REGISTER=true` activeaza trimiterea comenzii `/register PAROLA PAROLA` doar daca serverul cere inregistrarea.
- Daca sistemul anti-bot nLogin blocheaza clientii automatizati, botul nu incearca sa ocoleasca protectia. Administratorul trebuie sa configureze o exceptie permisa de versiunea/pluginul folosit sau sa contacteze suportul nLogin/hostului.

## Important
- Botul ruleaza separat de server. Un plan de hosting care permite doar procesul Paper nu poate rula si acest proces Node.js in acelasi server. Foloseste un VPS sau un serviciu Node.js separat, cu acordul hostului.
- Conectarea botului poate mentine serverul online doar daca politica hostului permite serverului sa ramana pornit cat timp exista un jucator conectat. Nu poate impiedica opririle programate sau limitele planului.
- Botul este un jucator real: poate aparea in TAB si poate primi damage. Pentru protectie impotriva damage-ului este necesara o configuratie separata pe server.
- Foloseste un cont dedicat botului si o parola unica.
