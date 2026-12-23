package com.example.demo.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
		List<CartItemResponse> items,
		int itemCount,
		BigDecimal subtotal,
		BigDecimal shipping,
		BigDecimal total,
		List<String> notices
) {
}
