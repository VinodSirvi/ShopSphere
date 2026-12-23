package com.example.demo.service;

import java.time.Instant;
import java.util.Base64;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import com.example.demo.entity.User;

@Service
public class JwtService {

	private final JwtEncoder jwtEncoder;
	private final String issuer;
	private final long expirationSeconds;
	private final long rememberExpirationSeconds;

	public JwtService(
			JwtEncoder jwtEncoder,
			@Value("${app.jwt.issuer:shopsphere}") String issuer,
			@Value("${app.jwt.expiration-seconds:3600}") long expirationSeconds,
			@Value("${app.jwt.remember-expiration-seconds:86400}") long rememberExpirationSeconds
	) {
		if (expirationSeconds <= 0 || rememberExpirationSeconds <= 0) {
			throw new IllegalStateException("JWT expiration values must be positive.");
		}
		this.jwtEncoder = jwtEncoder;
		this.issuer = issuer;
		this.expirationSeconds = expirationSeconds;
		this.rememberExpirationSeconds = rememberExpirationSeconds;
	}

	public static SecretKey parseSecretKey(String base64Secret) {
		if (base64Secret == null || base64Secret.isBlank()) {
			throw new IllegalStateException(
					"JWT_SECRET is missing. Set JWT_SECRET to a Base64-encoded secret of at least 32 bytes."
			);
		}
		final byte[] keyBytes;
		try {
			keyBytes = Base64.getDecoder().decode(base64Secret.trim());
		} catch (IllegalArgumentException ex) {
			throw new IllegalStateException("JWT_SECRET must be valid Base64.", ex);
		}
		if (keyBytes.length < 32) {
			throw new IllegalStateException(
					"JWT_SECRET must decode to at least 32 bytes (256 bits) for HS256."
			);
		}
		return new SecretKeySpec(keyBytes, "HmacSHA256");
	}

	public long getTtlSeconds(boolean remember) {
		return remember ? rememberExpirationSeconds : expirationSeconds;
	}

	public String generateToken(User user, boolean remember) {
		Instant now = Instant.now();
		long ttlSeconds = getTtlSeconds(remember);

		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(issuer)
				.issuedAt(now)
				.expiresAt(now.plusSeconds(ttlSeconds))
				.subject(String.valueOf(user.getId()))
				.claim("role", user.getRole().name())
				.build();

		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}
}
