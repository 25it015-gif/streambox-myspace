package com.ott.profile;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = {"http://localhost:5173", "https://streambox-myspace.vercel.app"})
public class AuthController {

    private final JdbcTemplate db;

    public AuthController(JdbcTemplate db) {
        this.db = db;
    }

    private static String hash(String password, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 120000, 256);
        byte[] h = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        return Base64.getEncoder().encodeToString(h);
    }

    private static ResponseEntity<Map<String, Object>> error(HttpStatus status, String msg) {
        Map<String, Object> m = new HashMap<>();
        m.put("error", msg);
        return ResponseEntity.status(status).body(m);
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody Map<String, String> body) throws Exception {
        String name = body.getOrDefault("name", "").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        if (name.isEmpty() || !email.contains("@") || password.length() < 8) {
            return error(HttpStatus.BAD_REQUEST, "Enter name, valid email and password (min 8 characters)");
        }
        Integer exists = db.queryForObject("SELECT COUNT(*) FROM app_users WHERE email = ?", Integer.class, email);
        if (exists != null && exists > 0) {
            return error(HttpStatus.CONFLICT, "This email is already registered");
        }
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        String stored = Base64.getEncoder().encodeToString(salt) + ":" + hash(password, salt);
        Integer id = db.queryForObject("SELECT COALESCE(MAX(id), 100) + 1 FROM app_users", Integer.class);
        try {
            db.update("INSERT INTO app_users (id, name, email, password_hash) VALUES (?, ?, ?, ?)", id, name, email, stored);
        } catch (DuplicateKeyException e) {
            return error(HttpStatus.CONFLICT, "This email is already registered");
        }
        db.update("INSERT IGNORE INTO user_profile (user_id, display_name) VALUES (?, ?)", id, name);
        Map<String, Object> ok = new HashMap<>();
        ok.put("userId", id);
        ok.put("name", name);
        return ResponseEntity.ok(ok);
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) throws Exception {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        List<Map<String, Object>> rows = db.queryForList(
                "SELECT id, name, password_hash FROM app_users WHERE email = ?", email);
        if (rows.isEmpty()) {
            return error(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        Map<String, Object> u = rows.get(0);
        String[] parts = String.valueOf(u.get("password_hash")).split(":");
        byte[] salt = Base64.getDecoder().decode(parts[0]);
        byte[] a = hash(password, salt).getBytes();
        byte[] b = parts[1].getBytes();
        if (!MessageDigest.isEqual(a, b)) {
            return error(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        Map<String, Object> ok = new HashMap<>();
        ok.put("userId", u.get("id"));
        ok.put("name", u.get("name"));
        return ResponseEntity.ok(ok);
    }
}
