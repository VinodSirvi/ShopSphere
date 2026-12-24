package com.example.demo.controller;

import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.dto.UserResponse;
import com.example.demo.entity.User;
import com.example.demo.service.AuthService;
import com.example.demo.service.JwtService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;
	private final JwtService jwtService;
	private final String cookieName;
	private final boolean cookieSecure;
    private final String cookieSameSite;
     

	public AuthController(
			AuthService authService,
			JwtService jwtService,
			@Value("${app.jwt.cookie-name:shopsphere_auth}") String cookieName,
			@Value("${app.jwt.cookie-secure:false}") boolean cookieSecure,
			@Value("${app.jwt.cookie-same-site:Lax}") String cookieSameSite
	) {
		this.authService = authService;
		this.jwtService = jwtService;
		this.cookieName = cookieName;
		this.cookieSecure = cookieSecure;
		this.cookieSameSite = cookieSameSite;
	}

	@GetMapping("/csrf")
	public Map<String, String> csrf(CsrfToken csrfToken) {
		return Map.of(
				"token", csrfToken.getToken(),
				"headerName", csrfToken.getHeaderName()
		);
	}

	@PostMapping("/register")
	public ResponseEntity<Map<String, UserResponse>> register(@Valid @RequestBody RegisterRequest request) {
		User user = authService.register(request);
		String token = jwtService.generateToken(user, request.remember());
		return ResponseEntity.status(HttpStatus.CREATED)
				.header(HttpHeaders.SET_COOKIE, buildAuthCookie(token, request.remember()).toString())
				.body(Map.of("user", UserResponse.from(user)));
	}

	@PostMapping("/login")
	public ResponseEntity<Map<String, UserResponse>> login(@Valid @RequestBody LoginRequest request) {
		User user = authService.authenticate(request);
		String token = jwtService.generateToken(user, request.remember());
		return ResponseEntity.ok()
				.header(HttpHeaders.SET_COOKIE, buildAuthCookie(token, request.remember()).toString())
				.body(Map.of("user", UserResponse.from(user)));
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout() {
		ResponseCookie cleared = ResponseCookie.from(cookieName, "")
				.httpOnly(true)
				.secure(cookieSecure)
				.path("/")
				.sameSite(cookieSameSite)
				.maxAge(Duration.ZERO)
				.build();
		return ResponseEntity.noContent()
				.header(HttpHeaders.SET_COOKIE, cleared.toString())
				.build();
	}

	@GetMapping("/me")
	public ResponseEntity<Map<String, UserResponse>> me(Authentication authentication) {
		if (authentication == null || !(authentication.getPrincipal() instanceof Long userId)) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required.");
		}
		User user = authService.getUserById(userId);
		return ResponseEntity.ok(Map.of("user", UserResponse.from(user)));
	}

	private ResponseCookie buildAuthCookie(String token, boolean remember) {
		ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(cookieName, token)
				.httpOnly(true)
				.secure(cookieSecure)
				.path("/")
				.sameSite(cookieSameSite);
		if (remember) {
			builder.maxAge(Duration.ofSeconds(jwtService.getTtlSeconds(true)));
		}
		return builder.build();
	}
}
