package com.example.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
		@NotBlank(message = "Enter a valid email address.")
		@Email(message = "Enter a valid email address.")
		@Size(max = 254, message = "Email address is too long.")
		String email,

		@NotBlank(message = "Enter your password.")
		@Size(max = 72, message = "Password must be at most 72 characters.")
		String password,

		boolean remember
) {
}
