package com.example.demo.dto;

import java.time.Instant;

import com.example.demo.entity.User;

public record UserResponse(
		Long id,
		String name,
		String email,
		String phone,
		String role,
		Instant createdAt
) {
	public static UserResponse from(User user) {
		return new UserResponse(
				user.getId(),
				user.getName(),
				user.getEmail(),
				user.getPhone(),
				user.getRole().name(),
				user.getCreatedAt()
		);
	}
}
