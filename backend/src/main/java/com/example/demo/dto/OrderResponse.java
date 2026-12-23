package com.example.demo.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.example.demo.entity.Order;

public record OrderResponse(
		Long id,
		String orderNumber,
		Long userId,
		String status,
		String paymentMethod,
		String promoCode,
		BigDecimal subtotal,
		BigDecimal shipping,
		BigDecimal discount,
		BigDecimal total,
		ShippingDetails shippingDetails,
		List<OrderItemResponse> items,
		Instant createdAt,
		Instant updatedAt
) {
	public record ShippingDetails(
			String fullName,
			String email,
			String phone,
			String address,
			String city,
			String state,
			String pinCode,
			String country
	) {
	}

	public static OrderResponse from(Order order) {
		List<OrderItemResponse> itemResponses = order.getItems().stream()
				.map(OrderItemResponse::from)
				.toList();

		ShippingDetails shipping = new ShippingDetails(
				order.getShippingFullName(),
				order.getShippingEmail(),
				order.getShippingPhone(),
				order.getShippingAddress(),
				order.getShippingCity(),
				order.getShippingState(),
				order.getShippingPinCode(),
				order.getShippingCountry()
		);

		return new OrderResponse(
				order.getId(),
				order.getOrderNumber(),
				order.getUser() != null ? order.getUser().getId() : null,
				order.getStatus().name(),
				order.getPaymentMethod().name(),
				order.getPromoCode(),
				order.getSubtotal(),
				order.getShipping(),
				order.getDiscount(),
				order.getTotal(),
				shipping,
				itemResponses,
				order.getCreatedAt(),
				order.getUpdatedAt()
		);
	}
}
