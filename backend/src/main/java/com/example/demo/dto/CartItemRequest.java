package com.example.demo.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CartItemRequest(
		@Positive(message = "Product ID must be positive.")
		Long productId,

		@NotNull(message = "Quantity is required.")
		@Min(value = 1, message = "Quantity must be at least 1.")
		@Max(value = 999, message = "Quantity cannot exceed 999.")
		Integer quantity
) {
}
