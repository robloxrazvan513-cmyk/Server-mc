package ro.servermc.hunterbot;

import org.bukkit.Bukkit;
import org.bukkit.ChatColor;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.ArmorStand;
import org.bukkit.entity.Entity;
import org.bukkit.entity.EntityType;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.plugin.java.JavaPlugin;
import org.bukkit.scheduler.BukkitTask;
import org.bukkit.util.EulerAngle;

import java.util.concurrent.ThreadLocalRandom;

public final class HunterNetworkBot extends JavaPlugin {
    private static final String TAG = "hunternetwork_bot_npc";
    private ArmorStand npc;
    private BukkitTask movementTask;
    private Location home;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        if (getConfig().contains("saved-world")) {
            World world = Bukkit.getWorld(getConfig().getString("saved-world", ""));
            if (world != null) {
                home = new Location(world,
                        getConfig().getDouble("saved-x"),
                        getConfig().getDouble("saved-y"),
                        getConfig().getDouble("saved-z"),
                        (float) getConfig().getDouble("saved-yaw"),
                        (float) getConfig().getDouble("saved-pitch"));
                spawnNpc(home, false);
            }
        }
        getLogger().info("HunterNetworkBot enabled. Use /hunterbot spawn.");
    }

    @Override
    public void onDisable() {
        if (movementTask != null) movementTask.cancel();
        removeNpc();
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("hunterbot.admin")) {
            sender.sendMessage(ChatColor.RED + "Nu ai permisiunea necesara.");
            return true;
        }
        if (args.length == 0) {
            sender.sendMessage(ChatColor.AQUA + "Comenzi: /hunterbot spawn, /hunterbot remove, /hunterbot reload");
            return true;
        }
        switch (args[0].toLowerCase()) {
            case "spawn" -> {
                if (!(sender instanceof Player player)) {
                    sender.sendMessage("Comanda spawn trebuie folosita in joc.");
                    return true;
                }
                home = player.getLocation().getBlock().getLocation().add(0.5, 0, 0.5);
                getConfig().set("saved-world", home.getWorld().getName());
                getConfig().set("saved-x", home.getX());
                getConfig().set("saved-y", home.getY());
                getConfig().set("saved-z", home.getZ());
                getConfig().set("saved-yaw", home.getYaw());
                getConfig().set("saved-pitch", home.getPitch());
                saveConfig();
                spawnNpc(home, true);
                sender.sendMessage(ChatColor.GREEN + "HunterNetwork_Bot a fost creat.");
            }
            case "remove" -> {
                removeNpc();
                getConfig().set("saved-world", null);
                saveConfig();
                sender.sendMessage(ChatColor.YELLOW + "HunterNetwork_Bot a fost eliminat.");
            }
            case "reload" -> {
                reloadConfig();
                if (home != null) spawnNpc(home, true);
                sender.sendMessage(ChatColor.GREEN + "Setarile au fost reincarcate.");
            }
            default -> sender.sendMessage(ChatColor.RED + "Foloseste: /hunterbot spawn, /hunterbot remove sau /hunterbot reload");
        }
        return true;
    }

    private void spawnNpc(Location location, boolean announce) {
        removeNpc();
        if (location.getWorld() == null) return;
        for (Entity entity : location.getWorld().getNearbyEntities(location, 1.5, 2.5, 1.5)) {
            if (entity instanceof ArmorStand stand && stand.getScoreboardTags().contains(TAG)) stand.remove();
        }

        npc = (ArmorStand) location.getWorld().spawnEntity(location, EntityType.ARMOR_STAND);
        npc.addScoreboardTag(TAG);
        npc.setCustomName(color(getConfig().getString("npc.name", "&b&lHunterNetwork_Bot")));
        npc.setCustomNameVisible(true);
        npc.setVisible(true);
        npc.setArms(true);
        npc.setBasePlate(false);
        npc.setGravity(false);
        npc.setInvulnerable(true);
        npc.setCollidable(false);
        npc.setCanPickupItems(false);
        npc.setRemoveWhenFarAway(false);
        npc.getEquipment().setHelmet(new ItemStack(Material.PLAYER_HEAD));
        npc.getEquipment().setChestplate(new ItemStack(Material.DIAMOND_CHESTPLATE));
        npc.getEquipment().setLeggings(new ItemStack(Material.DIAMOND_LEGGINGS));
        npc.getEquipment().setBoots(new ItemStack(Material.DIAMOND_BOOTS));
        npc.getEquipment().setItemInMainHand(new ItemStack(Material.IRON_SWORD));
        startMovement();
    }

    private void startMovement() {
        if (movementTask != null) movementTask.cancel();
        long interval = Math.max(20, getConfig().getLong("npc.move-interval", 60));
        movementTask = Bukkit.getScheduler().runTaskTimer(this, () -> {
            if (npc == null || !npc.isValid() || home == null) return;
            ThreadLocalRandom random = ThreadLocalRandom.current();
            int radius = Math.max(1, getConfig().getInt("npc.radius", 5));
            double dx = random.nextDouble(-radius, radius + 1);
            double dz = random.nextDouble(-radius, radius + 1);
            Location target = home.clone().add(dx, 0, dz);
            target.setY(home.getY());
            if (!target.getBlock().isPassable() || !target.clone().add(0, 1, 0).getBlock().isPassable()
                    || !target.clone().subtract(0, 1, 0).getBlock().getType().isSolid()) {
                target = home.clone();
            }
            Location current = npc.getLocation();
            target.setYaw((float) Math.toDegrees(Math.atan2(-(target.getX() - current.getX()),
                    target.getZ() - current.getZ())));
            npc.teleport(target);
            if (random.nextDouble() < getConfig().getDouble("npc.hop-chance", 0.25)) {
                npc.setHeadPose(new EulerAngle(-0.25, 0, 0));
            } else {
                npc.setHeadPose(new EulerAngle(0, 0, 0));
            }
            if (random.nextDouble() < getConfig().getDouble("npc.gesture-chance", 0.30)) {
                npc.setRightArmPose(new EulerAngle(-1.7, 0, 0.15));
                Bukkit.getScheduler().runTaskLater(this, () -> {
                    if (npc != null && npc.isValid()) npc.setRightArmPose(new EulerAngle(0, 0, 0));
                }, 12L);
            }
        }, interval, interval);
    }

    private void removeNpc() {
        if (movementTask != null) {
            movementTask.cancel();
            movementTask = null;
        }
        if (npc != null && npc.isValid()) npc.remove();
        npc = null;
        if (home != null && home.getWorld() != null) {
            for (Entity entity : home.getWorld().getNearbyEntities(home, 2, 3, 2)) {
                if (entity instanceof ArmorStand stand && stand.getScoreboardTags().contains(TAG)) stand.remove();
            }
        }
    }

    private String color(String input) {
        return ChatColor.translateAlternateColorCodes('&', input == null ? "" : input);
    }
}
