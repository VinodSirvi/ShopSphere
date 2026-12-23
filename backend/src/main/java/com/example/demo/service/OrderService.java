package com.example.demo.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.CheckoutRequest;
import com.example.demo.dto.OrderResponse;
import com.example.demo.entity.CartItem;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderItem;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.Product;
import com.example.demo.entity.User;
import com.example.demo.repository.CartItemRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;

@Service
public class OrderService {

	private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("75.00");
	private static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("8.95");
	private static final String HELLO15_CODE = "HELLO15";
	private static final BigDecimal HELLO15_RATE = new BigDecimal("0.15");
	private static final BigDecimal ZERO_MONEY = new BigDecimal("0.00");
	private static final int MAX_ORDER_NUMBER_ATTEMPTS = 5;

	private final OrderRepository orderRepository;
	private final CartItemRepository cartItemRepository;
	private final ProductRepository productRepository;
	private final UserRepository userRepository;

	public OrderService(
			OrderRepository orderRepository,
			CartItemRepository cartItemRepository,
			ProductRepository productRepository,
			UserRepository userRepository
	) {
		this.orderRepository = orderRepository;
		this.cartItemRepository = cartItemRepository;
		this.productRepository = productRepository;
		this.userRepository = userRepository;
	}

	@Transactional
	public OrderResponse checkout(Long userId, CheckoutRequest request) {
		String phoneDigits = request.phone().replaceAll("\\D", "");
		if (phoneDigits.length() != 10) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit mobile number.");
		}
		String appliedPromoCode = normalizeAndValidatePromo(request.promoCode());

		User user = userRepository.findById(userId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required."));

		List<CartItem> cartItems = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
		if (cartItems.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your shopping bag is empty.");
		}

		// Sort product IDs consistently before acquiring PESSIMISTIC_WRITE locks to avoid deadlocks.
		List<Long> sortedProductIds = cartItems.stream()
				.map(item -> item.getProduct().getId())
				.distinct()
				.sorted()
				.toList();

		Map<Long, Product> lockedProducts = new HashMap<>();
		for (Long productId : sortedProductIds) {
			Product lockedProduct = productRepository.findByIdForUpdate(productId)
					.orElseThrow(() -> new ResponseStatusException(
							HttpStatus.CONFLICT,
							"A product in your bag is no longer available."
					));
			lockedProducts.put(productId, lockedProduct);
		}

		Order order = new Order();
		order.setUser(user);
		order.setOrderNumber(generateUniqueOrderNumber());
		order.setStatus(OrderStatus.PROCESSING);
		order.setPaymentMethod(request.paymentMethod());
		order.setPromoCode(appliedPromoCode);
		order.setShippingFullName(request.fullName().trim());
		order.setShippingEmail(request.email().trim().toLowerCase(Locale.ROOT));
		order.setShippingPhone(request.phone().trim());
		order.setShippingAddress(request.address().trim());
		order.setShippingCity(request.city().trim());
		order.setShippingState(request.state().trim());
		order.setShippingPinCode(request.pinCode().trim());
		order.setShippingCountry(request.country().trim());

		BigDecimal subtotal = ZERO_MONEY;
		for (CartItem cartItem : cartItems) {
			Product product = lockedProducts.get(cartItem.getProduct().getId());
			Integer quantity = cartItem.getQuantity();
			if (quantity == null || quantity < 1) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid quantity in shopping bag.");
			}
			int currentStock = product.getStock() != null ? product.getStock() : 0;
			if (currentStock < quantity) {
				throw new ResponseStatusException(
						HttpStatus.CONFLICT,
						"Insufficient stock for " + product.getName() + ". Available: " + currentStock + "."
				);
			}

			product.setStock(currentStock - quantity);
			productRepository.save(product);

			BigDecimal unitPrice = product.getPrice().setScale(2, RoundingMode.HALF_UP);
			BigDecimal lineTotal = unitPrice
					.multiply(BigDecimal.valueOf(quantity))
					.setScale(2, RoundingMode.HALF_UP);
			subtotal = subtotal.add(lineTotal);

			OrderItem orderItem = new OrderItem(
					order,
					product,
					product.getName(),
					product.getCategory(),
					product.getImageUrl(),
					unitPrice,
					quantity,
					lineTotal
			);
			order.addItem(orderItem);
		}

		subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
		BigDecimal discount = appliedPromoCode != null
				? subtotal.multiply(HELLO15_RATE).setScale(2, RoundingMode.HALF_UP)
				: ZERO_MONEY;
		BigDecimal shipping = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
				? ZERO_MONEY
				: STANDARD_SHIPPING_FEE;
		BigDecimal total = subtotal.subtract(discount).add(shipping)
				.max(BigDecimal.ZERO)
				.setScale(2, RoundingMode.HALF_UP);

		order.setSubtotal(subtotal);
		order.setDiscount(discount);
		order.setShipping(shipping);
		order.setTotal(total);

		Order savedOrder = orderRepository.save(order);
		cartItemRepository.deleteByUserId(userId);
		return OrderResponse.from(savedOrder);
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> getCustomerOrders(Long userId) {
		return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
				.map(OrderResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public OrderResponse getOrderByNumber(String orderNumber, Long userId, boolean isAdmin) {
		String normalized = normalizeOrderNumber(orderNumber);
		Order order = (isAdmin
				? orderRepository.findByOrderNumber(normalized)
				: orderRepository.findByOrderNumberAndUserId(normalized, userId))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));
		return OrderResponse.from(order);
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> getAllOrdersForAdmin(OrderStatus status) {
		List<Order> orders = status == null
				? orderRepository.findAllByOrderByCreatedAtDesc()
				: orderRepository.findByStatusOrderByCreatedAtDesc(status);
		return orders.stream()
				.map(OrderResponse::from)
				.toList();
	}

	@Transactional
	public OrderResponse updateOrderStatus(String orderNumber, OrderStatus nextStatus) {
		String normalized = normalizeOrderNumber(orderNumber);
		Order order = orderRepository.findByOrderNumberForUpdate(normalized)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found."));

		OrderStatus currentStatus = order.getStatus();
		if (currentStatus == nextStatus) {
			return OrderResponse.from(order);
		}
		validateStatusTransition(currentStatus, nextStatus);

		if (nextStatus == OrderStatus.CANCELLED) {
			restoreStockForCancelledOrder(order);
		}

		order.setStatus(nextStatus);
		Order savedOrder = orderRepository.save(order);
		return OrderResponse.from(savedOrder);
	}

	private void validateStatusTransition(OrderStatus currentStatus, OrderStatus nextStatus) {
		if (currentStatus == OrderStatus.DELIVERED) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Delivered orders cannot be modified.");
		}
		if (currentStatus == OrderStatus.CANCELLED) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled orders cannot be reopened.");
		}
		if (currentStatus == OrderStatus.SHIPPED && nextStatus == OrderStatus.PROCESSING) {
			throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"Order status cannot move backward from SHIPPED to PROCESSING."
			);
		}
	}

	private void restoreStockForCancelledOrder(Order order) {
		List<OrderItem> items = order.getItems();
		List<Long> sortedProductIds = items.stream()
				.map(OrderItem::getProduct)
				.filter(Objects::nonNull)
				.map(Product::getId)
				.distinct()
				.sorted()
				.toList();

		Map<Long, Product> lockedProducts = new HashMap<>();
		for (Long productId : sortedProductIds) {
			productRepository.findByIdForUpdate(productId)
					.ifPresent(product -> lockedProducts.put(productId, product));
		}

		for (OrderItem item : items) {
			Product ref = item.getProduct();
			if (ref == null) {
				continue;
			}
			Product lockedProduct = lockedProducts.get(ref.getId());
			if (lockedProduct != null) {
				int currentStock = lockedProduct.getStock() != null ? lockedProduct.getStock() : 0;
				lockedProduct.setStock(currentStock + item.getQuantity());
				productRepository.save(lockedProduct);
			}
		}
	}

	private String normalizeAndValidatePromo(String promoCode) {
		if (promoCode == null || promoCode.isBlank()) {
			return null;
		}
		String trimmed = promoCode.trim();
		if (HELLO15_CODE.equalsIgnoreCase(trimmed)) {
			return HELLO15_CODE;
		}
		throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid promo code.");
	}

	private String normalizeOrderNumber(String orderNumber) {
		if (orderNumber == null || orderNumber.isBlank()) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found.");
		}
		return orderNumber.trim().toUpperCase(Locale.ROOT);
	}

	private String generateUniqueOrderNumber() {
		for (int attempt = 0; attempt < MAX_ORDER_NUMBER_ATTEMPTS; attempt++) {
			String candidate = Order.generateOrderNumber();
			if (!orderRepository.existsByOrderNumber(candidate)) {
				return candidate;
			}
		}
		throw new ResponseStatusException(
				HttpStatus.INTERNAL_SERVER_ERROR,
				"Could not generate a unique order number. Please try again."
		);
	}
}
