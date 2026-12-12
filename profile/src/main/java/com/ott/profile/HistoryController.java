package com.ott.profile;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/history")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class HistoryController {

    private final JdbcTemplate db;

    public HistoryController(JdbcTemplate db) {
        this.db = db;
    }

    // Watch History
    @GetMapping
    public List<Map<String, Object>> all(@RequestParam int userId) {
        return db.queryForList(
            "SELECT * FROM watch_history WHERE user_id = ? ORDER BY watched_at DESC", userId);
    }

    // Continue Watching
    @GetMapping("/continue")
    public List<Map<String, Object>> unfinished(@RequestParam int userId) {
        return db.queryForList(
            "SELECT * FROM watch_history WHERE user_id = ? AND progress_minutes > 0 "
            + "AND progress_minutes < total_duration_minutes ORDER BY watched_at DESC", userId);
    }

    // Movie paartha vivaram save panna
    @PostMapping
    public String save(@RequestParam int userId, @RequestParam String movieTitle,
                       @RequestParam int progress, @RequestParam int total) {
        int updated = db.update(
            "UPDATE watch_history SET progress_minutes = ?, total_duration_minutes = ?, "
            + "watched_at = CURRENT_TIMESTAMP WHERE user_id = ? AND movie_title = ?",
            progress, total, userId, movieTitle);
        if (updated == 0) {
            db.update("INSERT INTO watch_history (user_id, movie_title, progress_minutes, "
                + "total_duration_minutes) VALUES (?, ?, ?, ?)",
                userId, movieTitle, progress, total);
        }
        return "Saved";
    }

    // History-la irundhu remove panna
    @DeleteMapping
    public String remove(@RequestParam int userId, @RequestParam String movieTitle) {
        db.update("DELETE FROM watch_history WHERE user_id = ? AND movie_title = ?", userId, movieTitle);
        return "Removed";
    }
}