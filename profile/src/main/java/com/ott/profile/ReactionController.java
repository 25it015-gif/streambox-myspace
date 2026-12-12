package com.ott.profile;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/reactions")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class ReactionController {

    private final JdbcTemplate db;

    public ReactionController(JdbcTemplate db) {
        this.db = db;
    }

    // User like panna movies
    @GetMapping("/likes")
    public List<Map<String, Object>> likes(@RequestParam int userId) {
        return db.queryForList("SELECT movie_title FROM movie_likes WHERE user_id = ? ORDER BY liked_at DESC", userId);
    }

    // Like / Unlike (toggle)
    @PostMapping("/like")
    public String like(@RequestParam int userId, @RequestParam String movieTitle) {
        int n = db.update("INSERT IGNORE INTO movie_likes (user_id, movie_title) VALUES (?, ?)", userId, movieTitle);
        if (n == 0) {
            db.update("DELETE FROM movie_likes WHERE user_id = ? AND movie_title = ?", userId, movieTitle);
            return "Unliked";
        }
        return "Liked";
    }

    // Ovvoru movie-kum like count + comment count
    @GetMapping("/counts")
    public List<Map<String, Object>> counts() {
        return db.queryForList(
            "SELECT t.movie_title, SUM(t.l) AS likes, SUM(t.c) AS comments FROM ("
            + "SELECT movie_title, 1 AS l, 0 AS c FROM movie_likes "
            + "UNION ALL SELECT movie_title, 0, 1 FROM movie_comments) t GROUP BY t.movie_title");
    }

    // Oru movie-oda comments
    @GetMapping("/comments")
    public List<Map<String, Object>> comments(@RequestParam String movieTitle) {
        return db.queryForList(
            "SELECT c.comment_id, c.user_id, c.comment_text, c.created_at, "
            + "COALESCE(p.display_name, 'User') AS display_name "
            + "FROM movie_comments c LEFT JOIN user_profile p ON p.user_id = c.user_id "
            + "WHERE c.movie_title = ? ORDER BY c.created_at DESC", movieTitle);
    }

    // Comment add
    @PostMapping("/comments")
    public String addComment(@RequestParam int userId, @RequestParam String movieTitle,
                             @RequestParam String text) {
        db.update("INSERT INTO movie_comments (user_id, movie_title, comment_text) VALUES (?, ?, ?)",
            userId, movieTitle, text);
        return "Commented";
    }

    // Own comment delete
    @DeleteMapping("/comments")
    public String deleteComment(@RequestParam int commentId, @RequestParam int userId) {
        db.update("DELETE FROM movie_comments WHERE comment_id = ? AND user_id = ?", commentId, userId);
        return "Deleted";
    }
}