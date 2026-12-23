package com.example.demo.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CartMergeRequest(
		@NotNull(message = "Cart items are required.")
		@Size(max = 100, message = "Too many cart items to merge at once.")
		List<@Valid CartMergeItem> items
) {
	public record CartMergeItem(
			@NotNull(message = "Product ID is required.")
			@Positive(message = "Product ID must be positive.")
			Long productId,

			@NotNull(message = "Quantity is required.")
			@Min(value = 1, message = "Quantity must be at least 1.")
			@Max(value = 999, message = "Quantity cannot exceed 999.")
			Integer quantity
	) {
	}
}
