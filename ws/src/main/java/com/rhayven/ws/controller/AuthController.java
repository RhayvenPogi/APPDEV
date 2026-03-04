package com.rhayven.ws.controller;

import com.rhayven.ws.model.User;
import com.rhayven.ws.repository.UserRepository;
import com.rhayven.ws.security.JwtUtil;
import org.springframework.http.*;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtUtil jwtUtil,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.jwtUtil               = jwtUtil;
        this.userRepository        = userRepository;
        this.passwordEncoder       = passwordEncoder;
    }

    // ── Register ────────────────────────────────────────────────────────────
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@RequestBody RegisterRequest req) {
        if (userRepository.existsByUsername(req.getUsername())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Username already taken"));
        }

        User user = new User(
            req.getUsername(),
            passwordEncoder.encode(req.getPassword()),
            req.getDisplayName() != null ? req.getDisplayName() : req.getUsername()
        );
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getUsername());
        return ResponseEntity.ok(Map.of(
            "token",       token,
            "username",    user.getUsername(),
            "displayName", user.getDisplayName()
        ));
    }

    // ── Login ────────────────────────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(@RequestBody LoginRequest req) {
        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getUsername(), req.getPassword())
            );
        } catch (AuthenticationException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }

        User user = userRepository.findByUsername(req.getUsername()).orElseThrow();
        String token = jwtUtil.generateToken(user.getUsername());

        return ResponseEntity.ok(Map.of(
            "token",       token,
            "username",    user.getUsername(),
            "displayName", user.getDisplayName()
        ));
    }

    // ── Users list (for DM recipient picker) ────────────────────────────────
    @GetMapping("/users")
    public ResponseEntity<?> getUsers() {
        return ResponseEntity.ok(
            userRepository.findAll().stream()
                .map(u -> Map.of(
                    "username",    u.getUsername(),
                    "displayName", u.getDisplayName()
                ))
                .toList()
        );
    }

    // ── Inner request DTOs ───────────────────────────────────────────────────
    public static class LoginRequest {
        private String username;
        private String password;
        public String getUsername() { return username; }
        public String getPassword() { return password; }
    }

    public static class RegisterRequest {
        private String username;
        private String password;
        private String displayName;
        public String getUsername()    { return username; }
        public String getPassword()    { return password; }
        public String getDisplayName() { return displayName; }
    }
}   