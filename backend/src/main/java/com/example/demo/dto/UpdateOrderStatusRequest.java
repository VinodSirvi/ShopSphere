package com.example.demo.dto;

import com.example.demo.entity.OrderStatus;

import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
		@NotNull(message = "Order status is required.")
		OrderStatus status
) {
}
