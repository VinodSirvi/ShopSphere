package com.example.demo.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.CartItemRequest;
import com.example.demo.dto.CartMergeRequest;
import com.example.demo.dto.CartResponse;
import com.example.demo.service.CartService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/cart")
public class CartController {

	private final CartService cartService;

	public CartController(CartService cartService) {
		this.cartService = cartService;
	}

	@GetMapping
	public ResponseEntity<CartResponse> getCart(Authentication authentication) {
		return ResponseEntity.ok(cartService.getCart(requireUserId(authentication)));
	}

	@PostMapping("/items")
	public ResponseEntity<CartResponse> addItem(
			Authentication authentication,
			@Valid @RequestBody CartItemRequest request
	) {
		return ResponseEntity.ok(cartService.addItem(requireUserId(authentication), request));
	}

	@PutMapping("/items/{productId}")
	public ResponseEntity<CartResponse> updateItemQuantity(
			Authentication authentication,
			@PathVariable Long productId,
			@Valid @RequestBody CartItemRequest request
	) {
		return ResponseEntity.ok(
				cartService.updateItemQuantity(requireUserId(authentication), productId, request)
		);
	}

	@DeleteMapping("/items/{productId}")
	public ResponseEntity<CartResponse> removeItem(
			Authentication authentication,
			@PathVariable Long productId
	) {
		return ResponseEntity.ok(cartService.removeItem(requireUserId(authentication), productId));
	}

	@PostMapping("/merge")
	public ResponseEntity<CartResponse> mergeCart(
			Authentication authentication,
			@Valid @RequestBody CartMergeRequest request
	) {
		return ResponseEntity.ok(cartService.mergeCart(requireUserId(authentication), request));
	}

	@DeleteMapping
	public ResponseEntity<Void> clearCart(Authentication authentication) {
		cartService.clearCart(requireUserId(authentication));
		return ResponseEntity.noContent().build();
	}

	private Long requireUserId(Authentication authentication) {
		if (authentication == null || !(authentication.getPrincipal() instanceof Long userId)) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required.");
		}
		return userId;
	}
}
