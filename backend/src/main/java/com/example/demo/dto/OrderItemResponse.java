package com.example.demo.dto;

import java.math.BigDecimal;

import com.example.demo.entity.OrderItem;

public record OrderItemResponse(
		Long id,
		Long productId,
		String productName,
		String category,
		String imageUrl,
		BigDecimal unitPrice,
		Integer quantity,
		BigDecimal lineTotal
) {
	public static OrderItemResponse from(OrderItem item) {
		return new OrderItemResponse(
				item.getId(),
				item.getProduct() != null ? item.getProduct().getId() : null,
				item.getProductName(),
				item.getCategory(),
				item.getImageUrl(),
				item.getUnitPrice(),
				item.getQuantity(),
				item.getLineTotal()
		);
	}
}
