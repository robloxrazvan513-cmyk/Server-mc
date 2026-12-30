# ServerMC Bridge

This Bukkit/Paper plugin reports live server status to the Server-mc web app. It is intended for Spigot, Paper and Purpur servers that support the Bukkit API.

## Build
Requires JDK 21 and Gradle 8. Run from this directory:

```bash
gradle build
```

The plugin JAR will be in `build/libs/servermc-bridge-1.0.0.jar`.

## Install and connect
1. Build the JAR and upload it to the Minecraft server's `plugins` folder.
2. Start the server once, then stop it.
3. Open `plugins/ServerMCBridge/config.yml`.
4. Set `dashboard-url` to the public base URL of your deployed Server-mc app (no trailing slash required).
5. Set `bridge-token` to the exact same secret as the app's `BRIDGE_TOKEN` environment variable.
6. Start the server again.

The web app must be restarted after adding/changing `BRIDGE_TOKEN`. The plugin sends a heartbeat every 30 seconds.

## Security
Use HTTPS. Keep the bridge token private. Anyone who knows it can submit fake status reports. Never commit your real token to GitHub.

## Compatibility
Built against Paper API 1.21.4 and Java 21. The Bukkit API is shared by Paper, Spigot and Purpur. This is not a Fabric or Forge mod; those platforms need separate integrations. The plugin reports status only: it cannot start a server after the host has shut down.
