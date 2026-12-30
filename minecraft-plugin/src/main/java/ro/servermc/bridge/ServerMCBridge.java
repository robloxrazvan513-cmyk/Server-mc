package ro.servermc.bridge;

import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public final class ServerMCBridge extends JavaPlugin {
    private HttpClient client;
    private String endpoint;
    private String token;
    private String serverName;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        String baseUrl = getConfig().getString("dashboard-url", "").trim();
        token = getConfig().getString("bridge-token", "").trim();
        serverName = getConfig().getString("server-name", "Minecraft Server");
        int interval = Math.max(10, getConfig().getInt("heartbeat-seconds", 30));

        if (baseUrl.isBlank() || baseUrl.contains("YOUR-SERVER-MC-APP") ||
                token.isBlank() || token.equals("CHANGE-ME")) {
            getLogger().severe("Configure dashboard-url and bridge-token in plugins/ServerMCBridge/config.yml");
            getServer().getPluginManager().disablePlugin(this);
            return;
        }

        endpoint = baseUrl.replaceAll("/+$", "") + "/api/minecraft/heartbeat";
        client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();

        sendHeartbeat(true);
        Bukkit.getScheduler().runTaskTimerAsynchronously(
                this, () -> sendHeartbeat(true), interval * 20L, interval * 20L
        );
        getLogger().info("ServerMC Bridge enabled. Sending heartbeat every " + interval + " seconds.");
    }

    private void sendHeartbeat(boolean online) {
        try {
            int players = online ? Bukkit.getOnlinePlayers().size() : 0;
            int maxPlayers = online ? Bukkit.getMaxPlayers() : 0;
            String version = Bukkit.getBukkitVersion();
            String payload = "{"
                    + "\"online\":" + online + ","
                    + "\"serverName\":\"" + jsonEscape(serverName) + "\","
                    + "\"version\":\"" + jsonEscape(version) + "\","
                    + "\"onlinePlayers\":" + players + ","
                    + "\"maxPlayers\":" + maxPlayers
                    + "}";

            HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .header("X-ServerMC-Token", token)
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            client.sendAsync(request, HttpResponse.BodyHandlers.discarding())
                    .thenAccept(response -> {
                        if (response.statusCode() < 200 || response.statusCode() >= 300) {
                            getLogger().warning("Dashboard heartbeat returned HTTP " + response.statusCode());
                        }
                    })
                    .exceptionally(error -> {
                        getLogger().warning("Could not send dashboard heartbeat: " + error.getMessage());
                        return null;
                    });
        } catch (Exception error) {
            getLogger().warning("Heartbeat error: " + error.getMessage());
        }
    }

    private String jsonEscape(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", " ").replace("\r", " ");
    }
}
