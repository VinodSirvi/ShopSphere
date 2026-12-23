package com.example.demo.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.example.demo.entity.CartItem;
import com.example.demo.entity.Product;

public record CartItemResponse(
		Long id,
		Long productId,
		String name,
		String description,
		String category,
		String imageUrl,
		BigDecimal price,
		BigDecimal discount,
		Double rating,
		Integer stock,
		Integer quantity,
		BigDecimal lineTotal
) {
	public static CartItemResponse from(CartItem item) {
		Product product = item.getProduct();
		BigDecimal unitPrice = product.getPrice().setScale(2, RoundingMode.HALF_UP);
		BigDecimal lineTotal = unitPrice
				.multiply(BigDecimal.valueOf(item.getQuantity()))
				.setScale(2, RoundingMode.HALF_UP);
		return new CartItemResponse(
				item.getId(),
				product.getId(),
				product.getName(),
				product.getDescription(),
				product.getCategory(),
				product.getImageUrl(),
				unitPrice,
				product.getDiscount(),
				product.getRating(),
				product.getStock(),
				item.getQuantity(),
				lineTotal
		);
	}
}
