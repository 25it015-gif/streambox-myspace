package com.ott.profile;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/profile")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class ProfileController {

    private final JdbcTemplate db;

    public ProfileController(JdbcTemplate db) {
        this.db = db;
    }

    // My Profile paarkka
    @GetMapping
    public List<Map<String, Object>> view(@RequestParam int userId) {
        return db.queryForList("SELECT * FROM user_profile WHERE user_id = ?", userId);
    }

    // Edit Profile (illana pudhusa create aagum) - user_id UNIQUE irukkanum
    @PutMapping
    public String save(@RequestParam int userId,
                       @RequestParam String displayName,
                       @RequestParam String bio) {
        db.update("INSERT INTO user_profile (user_id, display_name, bio) VALUES (?, ?, ?) "
                + "ON DUPLICATE KEY UPDATE display_name = ?, bio = ?",
                userId, displayName, bio, displayName, bio);
        return "Saved";
    }

    // Profile Picture (image URL save)
    @PutMapping("/image")
    public String saveImage(@RequestParam int userId, @RequestParam String imageUrl) {
        db.update("INSERT INTO user_profile (user_id, profile_image) VALUES (?, ?) "
                + "ON DUPLICATE KEY UPDATE profile_image = ?",
                userId, imageUrl, imageUrl);
        return "Image saved";
    }
}