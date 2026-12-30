# Server-mc · HunterNetwork Bot

Panou web privat pentru un bot Minecraft Java care se conectează ca jucător și încearcă automat reconectarea când pierde conexiunea.

## Ce include
- Panou web responsive în limba română.
- Start / Stop și stare de conectare.
- IP, port, nume, versiune și interval de reconectare configurabile.
- Consolă cu evenimente și erori.
- Parolă pentru accesul la panou.

## Rulare locală
Necesită Node.js 20 sau mai nou.

1. Copiază `.env.example` în `.env`.
2. Setează o parolă puternică la `DASHBOARD_PASSWORD` și un secret lung la `SESSION_SECRET`.
3. Rulează:
   ```bash
   npm install
   npm start
   ```
4. Deschide `http://localhost:3000` și autentifică-te.

## Găzduire permanentă
Publică proiectul pe un serviciu care rulează permanent aplicații Node.js sau folosește Docker. Configurează variabilele din `.env.example` în setările serviciului. Un serviciu gratuit poate opri aplicația după inactivitate sau poate avea limite; pentru 24/7 stabil este necesar un plan care permite procese persistente.

## Important
- Acest proiect este un bot Java, nu un plugin Bukkit/Spigot și nu este un server Minecraft.
- Botul nu poate porni un server complet oprit. Se reconectează când serverul este disponibil din nou.
- Modul `offline` funcționează numai dacă serverul acceptă conturi offline (`online-mode=false`). Pentru servere premium folosește `microsoft` și finalizează autentificarea Microsoft pe mașina de găzduire.
- Nu pune parola panoului, tokenuri sau date Microsoft în GitHub. Folosește variabilele secrete ale serviciului de găzduire.
- Folosește botul doar pe servere unde ai permisiunea administratorului. Unele hosturi pot interzice boți AFK sau conexiuni automate.
