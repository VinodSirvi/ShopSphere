package com.example.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "Enter your full name.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String name,

		@NotBlank(message = "Enter a valid email address.")
		@Email(message = "Enter a valid email address.")
		@Size(max = 254, message = "Email address is too long.")
		String email,

		@NotBlank(message = "Enter a valid 10-digit mobile number.")
		@Size(max = 20, message = "Phone number is too long.")
		String phone,

		@NotBlank(message = "Use at least 8 characters.")
		@Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters.")
		String password,

		boolean remember
) {
}
