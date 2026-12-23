package com.example.demo.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.CartItemRequest;
import com.example.demo.dto.CartItemResponse;
import com.example.demo.dto.CartMergeRequest;
import com.example.demo.dto.CartResponse;
import com.example.demo.entity.CartItem;
import com.example.demo.entity.Product;
import com.example.demo.entity.User;
import com.example.demo.repository.CartItemRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;

@Service
public class CartService {

	private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("75.00");
	private static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("8.95");
	private static final BigDecimal ZERO_MONEY = new BigDecimal("0.00");

	private final CartItemRepository cartItemRepository;
	private final ProductRepository productRepository;
	private final UserRepository userRepository;

	public CartService(
			CartItemRepository cartItemRepository,
			ProductRepository productRepository,
			UserRepository userRepository
	) {
		this.cartItemRepository = cartItemRepository;
		this.productRepository = productRepository;
		this.userRepository = userRepository;
	}

	@Transactional(readOnly = true)
	public CartResponse getCart(Long userId) {
		List<CartItem> items = cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId);
		List<String> notices = new ArrayList<>();
		for (CartItem item : items) {
			Product product = item.getProduct();
			int stock = product.getStock() != null ? product.getStock() : 0;
			if (stock < 1) {
				notices.add(product.getName() + " is currently out of stock.");
			} else if (item.getQuantity() > stock) {
				notices.add("Only " + stock + " of " + product.getName() + " currently available.");
			}
		}
		return buildCartResponse(items, notices);
	}

	@Transactional
	public CartResponse addItem(Long userId, CartItemRequest request) {
		if (request.productId() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product ID is required.");
		}
		User user = requireUser(userId);
		Product product = requireProduct(request.productId());
		int availableStock = requireInStock(product);

		CartItem cartItem = cartItemRepository.findByUserIdAndProductId(userId, product.getId())
				.orElse(null);
		int currentQuantity = cartItem != null ? cartItem.getQuantity() : 0;
		int targetQuantity = currentQuantity + request.quantity();
		if (targetQuantity > availableStock) {
			throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"Only " + availableStock + " available for " + product.getName() + "."
			);
		}

		if (cartItem == null) {
			cartItem = new CartItem(user, product, targetQuantity);
		} else {
			cartItem.setQuantity(targetQuantity);
		}
		cartItemRepository.saveAndFlush(cartItem);

		return buildCartResponse(
				cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId),
				List.of()
		);
	}

	@Transactional
	public CartResponse updateItemQuantity(Long userId, Long productId, CartItemRequest request) {
		if (request.productId() != null && !request.productId().equals(productId)) {
			throw new ResponseStatusException(
					HttpStatus.BAD_REQUEST,
					"Product ID in request body does not match URL path."
			);
		}
		CartItem cartItem = cartItemRepository.findByUserIdAndProductId(userId, productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart item not found."));
		Product product = requireProduct(productId);
		int availableStock = requireInStock(product);

		if (request.quantity() > availableStock) {
			throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"Choose a quantity between 1 and " + availableStock + "."
			);
		}

		cartItem.setQuantity(request.quantity());
		cartItemRepository.saveAndFlush(cartItem);

		return buildCartResponse(
				cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId),
				List.of()
		);
	}

	@Transactional
	public CartResponse removeItem(Long userId, Long productId) {
		cartItemRepository.deleteByUserIdAndProductId(userId, productId);
		return buildCartResponse(
				cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId),
				List.of()
		);
	}

	@Transactional
	public CartResponse mergeCart(Long userId, CartMergeRequest request) {
		User user = requireUser(userId);
		Map<Long, Integer> combinedIncoming = new LinkedHashMap<>();
		for (CartMergeRequest.CartMergeItem item : request.items()) {
			combinedIncoming.merge(item.productId(), item.quantity(), (a, b) -> Math.min(999, a + b));
		}

		List<CartItem> existingItems = cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId);
		Map<Long, CartItem> existingByProductId = new LinkedHashMap<>();
		for (CartItem existing : existingItems) {
			existingByProductId.put(existing.getProduct().getId(), existing);
		}

		List<String> notices = new ArrayList<>();
		for (Map.Entry<Long, Integer> entry : combinedIncoming.entrySet()) {
			Long productId = entry.getKey();
			int incomingQuantity = entry.getValue();

			Optional<Product> productOpt = productRepository.findById(productId);
			if (productOpt.isEmpty()) {
				notices.add("Removed an unavailable item from your saved bag.");
				continue;
			}
			Product product = productOpt.get();
			int stock = product.getStock() != null ? product.getStock() : 0;
			if (stock < 1) {
				notices.add(product.getName() + " is out of stock and was skipped.");
				continue;
			}

			CartItem existing = existingByProductId.get(productId);
			int currentQuantity = existing != null ? existing.getQuantity() : 0;
			int desiredQuantity = currentQuantity + incomingQuantity;
			int finalQuantity = Math.min(desiredQuantity, stock);

			if (finalQuantity < desiredQuantity) {
				notices.add("Adjusted " + product.getName() + " quantity to available stock (" + stock + ").");
			}

			if (finalQuantity >= 1) {
				if (existing != null) {
					existing.setQuantity(finalQuantity);
					cartItemRepository.save(existing);
				} else {
					CartItem created = new CartItem(user, product, finalQuantity);
					cartItemRepository.save(created);
					existingByProductId.put(productId, created);
				}
			}
		}

		return buildCartResponse(
				cartItemRepository.findWithProductByUserIdOrderByCreatedAtAsc(userId),
				notices
		);
	}

	@Transactional
	public void clearCart(Long userId) {
		cartItemRepository.deleteByUserId(userId);
	}

	private User requireUser(Long userId) {
		return userRepository.findById(userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required."));
	}

	private Product requireProduct(Long productId) {
		return productRepository.findById(productId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));
	}

	private int requireInStock(Product product) {
		int stock = product.getStock() != null ? product.getStock() : 0;
		if (stock < 1) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, product.getName() + " is currently out of stock.");
		}
		return stock;
	}

	private CartResponse buildCartResponse(List<CartItem> items, List<String> notices) {
		List<CartItemResponse> itemResponses = items.stream()
				.map(CartItemResponse::from)
				.toList();

		int itemCount = 0;
		BigDecimal subtotal = ZERO_MONEY;
		for (CartItemResponse item : itemResponses) {
			itemCount += item.quantity();
			subtotal = subtotal.add(item.lineTotal());
		}
		subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);

		BigDecimal shipping = itemResponses.isEmpty() || subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
				? ZERO_MONEY
				: STANDARD_SHIPPING_FEE;
		BigDecimal total = subtotal.add(shipping).setScale(2, RoundingMode.HALF_UP);

		return new CartResponse(
				itemResponses,
				itemCount,
				subtotal,
				shipping,
				total,
				List.copyOf(notices)
		);
	}
}
