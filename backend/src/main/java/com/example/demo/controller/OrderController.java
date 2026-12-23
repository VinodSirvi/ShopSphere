package com.example.demo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.CheckoutRequest;
import com.example.demo.dto.OrderResponse;
import com.example.demo.service.OrderService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

	private final OrderService orderService;

	public OrderController(OrderService orderService) {
		this.orderService = orderService;
	}

	@PostMapping("/checkout")
	public ResponseEntity<OrderResponse> checkout(
			Authentication authentication,
			@Valid @RequestBody CheckoutRequest request
	) {
		OrderResponse order = orderService.checkout(requireUserId(authentication), request);
		return ResponseEntity.status(HttpStatus.CREATED).body(order);
	}

	@GetMapping("/my")
	public ResponseEntity<List<OrderResponse>> getMyOrders(Authentication authentication) {
		return ResponseEntity.ok(orderService.getCustomerOrders(requireUserId(authentication)));
	}

	@GetMapping("/{orderNumber}")
	public ResponseEntity<OrderResponse> getOrder(
			Authentication authentication,
			@PathVariable String orderNumber
	) {
		Long userId = requireUserId(authentication);
		boolean isAdmin = authentication.getAuthorities().stream()
				.anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
		return ResponseEntity.ok(orderService.getOrderByNumber(orderNumber, userId, isAdmin));
	}

	private Long requireUserId(Authentication authentication) {
		if (authentication == null || !(authentication.getPrincipal() instanceof Long userId)) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required.");
		}
		return userId;
	}
}
