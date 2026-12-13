package com.ott.profile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class SubscriptionController {

    private final JdbcTemplate db;

    public SubscriptionController(JdbcTemplate db) {
        this.db = db;
    }

    private static Map<String, Object> plan(int id, String name, int price, boolean pop, String... features) {
        Map<String, Object> p = new HashMap<>();
        p.put("id", id);
        p.put("name", name);
        p.put("price", price);
        p.put("pop", pop);
        p.put("features", List.of(features));
        return p;
    }

    private static final List<Map<String, Object>> PLANS = List.of(
            plan(1, "Basic", 149, false, "HD quality", "1 screen", "Movies and series"),
            plan(2, "Standard", 299, true, "Full HD quality", "2 screens", "Movies and series"),
            plan(3, "Premium", 499, false, "4K quality", "4 screens", "Movies and series"));

    private static Map<String, Object> findPlan(Object id) {
        for (Map<String, Object> p : PLANS) {
            if (p.get("id").equals(((Number) id).intValue())) return p;
        }
        return null;
    }

    private void log(int userId, int planId, String action) {
        db.update("INSERT INTO subscription_history (user_id, plan_id, action) VALUES (?, ?, ?)",
                userId, planId, action);
    }

    private List<Map<String, Object>> current(int userId) {
        return db.queryForList(
                "SELECT plan_id, UNIX_TIMESTAMP(started_at) * 1000 AS startedAt, "
                + "UNIX_TIMESTAMP(renews_at) * 1000 AS renewsAt, "
                + "GREATEST(DATEDIFF(renews_at, NOW()), 0) AS daysLeft "
                + "FROM subscription WHERE user_id = ?", userId);
    }

    @GetMapping("/plans")
    public List<Map<String, Object>> plans() {
        return PLANS;
    }

    @GetMapping("/subscription/status")
    public Map<String, Object> status(@RequestParam int userId) {
        Map<String, Object> result = new HashMap<>();
        List<Map<String, Object>> rows = current(userId);
        if (rows.isEmpty()) {
            result.put("plan", null);
            return result;
        }
        Map<String, Object> row = rows.get(0);
        long renewsAt = ((Number) row.get("renewsAt")).longValue();
        result.put("plan", findPlan(row.get("plan_id")));
        result.put("startedAt", ((Number) row.get("startedAt")).longValue());
        result.put("renewsAt", renewsAt);
        result.put("daysLeft", row.get("daysLeft"));
        result.put("active", renewsAt > System.currentTimeMillis());
        return result;
    }

    @PostMapping("/subscribe")
    public ResponseEntity<Map<String, String>> subscribe(@RequestParam int userId, @RequestParam int planId) {
        Map<String, Object> p = findPlan(planId);
        if (p == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Unknown plan"));
        }
        boolean had = !current(userId).isEmpty();
        db.update("REPLACE INTO subscription (user_id, plan_id, started_at, renews_at) "
                + "VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))", userId, planId);
        log(userId, planId, had ? "switched" : "subscribed");
        return ResponseEntity.ok(Map.of("message", "You are now on the " + p.get("name") + " plan"));
    }

    @PostMapping("/cancel")
    public Map<String, String> cancel(@RequestParam int userId) {
        List<Map<String, Object>> rows = current(userId);
        if (rows.isEmpty()) {
            return Map.of("message", "No active plan to cancel");
        }
        log(userId, ((Number) rows.get(0).get("plan_id")).intValue(), "cancelled");
        db.update("DELETE FROM subscription WHERE user_id = ?", userId);
        return Map.of("message", "Subscription cancelled");
    }

    @GetMapping("/subscription/history")
    public List<Map<String, Object>> history(@RequestParam int userId) {
        List<Map<String, Object>> rows = db.queryForList(
                "SELECT UNIX_TIMESTAMP(created_at) * 1000 AS date, plan_id, action "
                + "FROM subscription_history WHERE user_id = ? ORDER BY id DESC", userId);
        for (Map<String, Object> r : rows) {
            Map<String, Object> p = findPlan(r.remove("plan_id"));
            r.put("date", ((Number) r.get("date")).longValue());
            r.put("plan", p == null ? "" : p.get("name"));
            r.put("price", p == null ? 0 : p.get("price"));
        }
        return rows;
    }
}
