package com.ott.profile;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/watchlist")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class WatchlistController {

    private final JdbcTemplate db;

    public WatchlistController(JdbcTemplate db) {
        this.db = db;
    }

    // Saved movies paarkka
    @GetMapping
    public List<Map<String, Object>> list(@RequestParam int userId) {
        return db.queryForList("SELECT * FROM watchlist WHERE user_id = ?", userId);
    }

    // Movie add panna
    @PostMapping
    public String add(@RequestParam int userId, @RequestParam String movieTitle) {
        db.update("INSERT IGNORE INTO watchlist (user_id, movie_title) VALUES (?, ?)", userId, movieTitle);
        return "Added";
    }

    // Movie remove panna
    @DeleteMapping
    public String remove(@RequestParam int userId, @RequestParam String movieTitle) {
        db.update("DELETE FROM watchlist WHERE user_id = ? AND movie_title = ?", userId, movieTitle);
        return "Removed";
    }
}