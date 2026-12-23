package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.example.demo.entity.Order;
import com.example.demo.entity.Product;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.CartItemRepository;
import com.example.demo.repository.OrderItemRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.JwtService;
import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CartAndOrderIntegrationTests {

	private static final String TEST_JWT_SECRET = generateSecret();

	private static String generateSecret() {
		byte[] bytes = new byte[32];
		new SecureRandom().nextBytes(bytes);
		return Base64.getEncoder().encodeToString(bytes);
	}

	@DynamicPropertySource
	static void registerProperties(DynamicPropertyRegistry registry) {
		registry.add("app.jwt.secret", () -> TEST_JWT_SECRET);
	}

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private ProductRepository productRepository;

	@Autowired
	private CartItemRepository cartItemRepository;

	@Autowired
	private OrderRepository orderRepository;

	@Autowired
	private OrderItemRepository orderItemRepository;

	private User customerA;
	private User customerB;
	private User admin;

	@BeforeEach
	void setUp() {
		orderRepository.deleteAll();
		cartItemRepository.deleteAll();
		productRepository.deleteAll();
		userRepository.deleteAll();

		customerA = saveUser("Alice Shopper", "alice@example.com", "9876543210", Role.CUSTOMER, "AlicePass#1");
		customerB = saveUser("Bob Shopper", "bob@example.com", "9123456789", Role.CUSTOMER, "BobPass#123");
		admin = saveUser("Admin User", "admin@example.com", "9999999999", Role.ADMIN, "AdminPass#1");
	}

	private User saveUser(String name, String email, String phone, Role role, String rawPassword) {
		User user = new User();
		user.setName(name);
		user.setEmail(email);
		user.setPhone(phone);
		user.setRole(role);
		user.setPasswordHash(passwordEncoder.encode(rawPassword));
		return userRepository.save(user);
	}

	private Product saveProduct(String name, String price, int stock, String category) {
		Product product = new Product();
		product.setName(name);
		product.setDescription(name + " description");
		product.setPrice(new BigDecimal(price));
		product.setCategory(category);
		product.setImageUrl("https://images.unsplash.com/photo-1505740420928-5e560c06d30e");
		product.setStock(stock);
		product.setDiscount(BigDecimal.ZERO);
		product.setRating(4.8);
		return productRepository.save(product);
	}

	private String bearerFor(User user) {
		return "Bearer " + jwtService.generateToken(user, false);
	}

	private record AuthSession(Cookie authCookie, Cookie xsrfCookie, String xsrfToken) {
	}

	private AuthSession loginWithCookieAndCsrf(String email, String password) throws Exception {
		MvcResult initialCsrf = mockMvc.perform(get("/api/auth/csrf"))
				.andExpect(status().isOk())
				.andReturn();
		Cookie initXsrfCookie = initialCsrf.getResponse().getCookie("XSRF-TOKEN");
		String initToken = JsonPath.read(initialCsrf.getResponse().getContentAsString(), "$.token");

		MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
						.cookie(initXsrfCookie)
						.header("X-XSRF-TOKEN", initToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"%s","password":"%s","remember":false}
								""".formatted(email, password)))
				.andExpect(status().isOk())
				.andReturn();

		Cookie authCookie = loginResult.getResponse().getCookie("shopsphere_auth");
		MvcResult postLoginCsrf = mockMvc.perform(get("/api/auth/csrf").cookie(authCookie))
				.andExpect(status().isOk())
				.andReturn();
		Cookie freshXsrfCookie = postLoginCsrf.getResponse().getCookie("XSRF-TOKEN");
		String freshToken = JsonPath.read(postLoginCsrf.getResponse().getContentAsString(), "$.token");
		return new AuthSession(authCookie, freshXsrfCookie, freshToken);
	}

	private String checkoutPayload(String paymentMethod, String promoCode) {
		String promoJson = promoCode == null ? "null" : "\"" + promoCode + "\"";
		return """
				{
					"fullName": "Alice Shopper",
					"email": "alice@example.com",
					"phone": "98765 43210",
					"address": "42 Garden Lane",
					"city": "Mumbai",
					"state": "Maharashtra",
					"pinCode": "400001",
					"country": "India",
					"paymentMethod": "%s",
					"promoCode": %s
				}
				""".formatted(paymentMethod, promoJson);
	}

	@Test
	void cartCrudIsScopedToAuthenticatedCustomerAndValidatesStockAndInput() throws Exception {
		Product mug = saveProduct("Ceramic Mug", "25.00", 3, "Home & Living");
		Product lamp = saveProduct("Arc Lamp", "60.00", 2, "Home & Living");
		Product outOfStock = saveProduct("Sold Out Watch", "120.00", 0, "Accessories");

		AuthSession alice = loginWithCookieAndCsrf("alice@example.com", "AlicePass#1");
		String bobBearer = bearerFor(customerB);

		// Alice adds 2 mugs via cookie + CSRF
		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":2}
								""".formatted(mug.getId())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(2))
				.andExpect(jsonPath("$.subtotal").value(50.00))
				.andExpect(jsonPath("$.shipping").value(8.95))
				.andExpect(jsonPath("$.total").value(58.95));

		// Bob cannot see or modify Alice's cart
		mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bobBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(0))
				.andExpect(jsonPath("$.items").isEmpty());

		mockMvc.perform(put("/api/cart/items/" + mug.getId())
						.header(HttpHeaders.AUTHORIZATION, bobBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"quantity\":1}"))
				.andExpect(status().isNotFound());

		mockMvc.perform(delete("/api/cart/items/" + mug.getId())
						.header(HttpHeaders.AUTHORIZATION, bobBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(0));

		// Alice's cart is unaffected
		mockMvc.perform(get("/api/cart").cookie(alice.authCookie()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(2));

		// Invalid quantities, nonexistent product, out of stock, exceeding stock
		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":0}
								""".formatted(mug.getId())))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.quantity").exists());

		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"productId\":999999,\"quantity\":1}"))
				.andExpect(status().isNotFound());

		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(outOfStock.getId())))
				.andExpect(status().isConflict());

		// Alice already has 2 mugs (stock=3); adding 2 more exceeds stock -> 409
		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":2}
								""".formatted(mug.getId())))
				.andExpect(status().isConflict());

		// Update mug quantity to 3 and add 1 lamp -> free shipping threshold unlocked
		mockMvc.perform(put("/api/cart/items/" + mug.getId())
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"quantity\":3}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.subtotal").value(75.00))
				.andExpect(jsonPath("$.shipping").value(0.00));

		mockMvc.perform(post("/api/cart/items")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(lamp.getId())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(4));

		// Remove mug, then clear cart
		mockMvc.perform(delete("/api/cart/items/" + mug.getId())
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(1))
				.andExpect(jsonPath("$.items[0].productId").value(lamp.getId()));

		mockMvc.perform(delete("/api/cart")
						.cookie(alice.authCookie(), alice.xsrfCookie())
						.header("X-XSRF-TOKEN", alice.xsrfToken()))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/cart").cookie(alice.authCookie()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(0))
				.andExpect(jsonPath("$.items").isEmpty());
	}

	@Test
	void guestCartMergeClampsToStockAndSkipsMissingOrOutOfStockProducts() throws Exception {
		Product mug = saveProduct("Ceramic Mug", "25.00", 3, "Home & Living");
		Product outOfStock = saveProduct("Sold Out Watch", "120.00", 0, "Accessories");
		Product tote = saveProduct("Canvas Tote", "48.00", 4, "Fashion");

		String aliceBearer = bearerFor(customerA);

		// Alice already has 1 mug in her DB cart
		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(mug.getId())))
				.andExpect(status().isOk());

		String mergePayload = """
				{
					"items": [
						{"productId": %d, "quantity": 5},
						{"productId": %d, "quantity": 1},
						{"productId": 999999, "quantity": 2},
						{"productId": %d, "quantity": 2}
					]
				}
				""".formatted(mug.getId(), outOfStock.getId(), tote.getId());

		mockMvc.perform(post("/api/cart/merge")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(mergePayload))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(5))
				.andExpect(jsonPath("$.items.length()").value(2))
				.andExpect(jsonPath("$.items[0].quantity").value(3))
				.andExpect(jsonPath("$.items[1].quantity").value(2))
				.andExpect(jsonPath("$.notices.length()").value(3));
	}

	@Test
	void checkoutIgnoresClientPricesAppliesShippingAndHello15ReducesStockAndClearsCart() throws Exception {
		Product shirt = saveProduct("Linen Shirt", "30.00", 5, "Fashion");
		Product serum = saveProduct("Glow Serum", "40.00", 6, "Beauty");
		String aliceBearer = bearerFor(customerA);

		// Case 1: subtotal 60.00 (< 75) -> shipping 8.95, ignore tampered prices/totals/userId
		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":2}
								""".formatted(shirt.getId())))
				.andExpect(status().isOk());

		String tamperedPayload = """
				{
					"userId": %d,
					"orderNumber": "SS-TAMPERED",
					"status": "DELIVERED",
					"price": 1.00,
					"subtotal": 1.00,
					"shipping": 0.00,
					"discount": 50.00,
					"total": 1.00,
					"fullName": "Alice Shopper",
					"email": "alice@example.com",
					"phone": "9876543210",
					"address": "42 Garden Lane",
					"city": "Mumbai",
					"state": "Maharashtra",
					"pinCode": "400001",
					"country": "India",
					"paymentMethod": "CASH_ON_DELIVERY",
					"promoCode": null
				}
				""".formatted(customerB.getId());

		MvcResult res1 = mockMvc.perform(post("/api/orders/checkout")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(tamperedPayload))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.userId").value(customerA.getId()))
				.andExpect(jsonPath("$.status").value("PROCESSING"))
				.andExpect(jsonPath("$.paymentMethod").value("CASH_ON_DELIVERY"))
				.andExpect(jsonPath("$.subtotal").value(60.00))
				.andExpect(jsonPath("$.shipping").value(8.95))
				.andExpect(jsonPath("$.discount").value(0.00))
				.andExpect(jsonPath("$.total").value(68.95))
				.andExpect(jsonPath("$.items[0].productName").value("Linen Shirt"))
				.andExpect(jsonPath("$.items[0].unitPrice").value(30.00))
				.andExpect(jsonPath("$.items[0].quantity").value(2))
				.andExpect(jsonPath("$.items[0].lineTotal").value(60.00))
				.andReturn();

		String createdOrderNumber = JsonPath.read(res1.getResponse().getContentAsString(), "$.orderNumber");
		assertThat(createdOrderNumber).startsWith("SS-").isNotEqualTo("SS-TAMPERED");

		assertThat(productRepository.findById(shirt.getId()).orElseThrow().getStock()).isEqualTo(3);
		assertThat(cartItemRepository.findByUserIdOrderByCreatedAtAsc(customerA.getId())).isEmpty();

		// Case 2: subtotal 80.00 (>= 75) + HELLO15 (15% off = 12.00) -> shipping 0.00, total 68.00
		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":2}
								""".formatted(serum.getId())))
				.andExpect(status().isOk());

		// Invalid promo code rejected cleanly
		mockMvc.perform(post("/api/orders/checkout")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(checkoutPayload("ONLINE_DEMO", "BADCODE")))
				.andExpect(status().isBadRequest());

		mockMvc.perform(post("/api/orders/checkout")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(checkoutPayload("ONLINE_DEMO", " hello15 ")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.promoCode").value("HELLO15"))
				.andExpect(jsonPath("$.subtotal").value(80.00))
				.andExpect(jsonPath("$.discount").value(12.00))
				.andExpect(jsonPath("$.shipping").value(0.00))
				.andExpect(jsonPath("$.total").value(68.00));

		assertThat(productRepository.findById(serum.getId()).orElseThrow().getStock()).isEqualTo(4);
		assertThat(cartItemRepository.findByUserIdOrderByCreatedAtAsc(customerA.getId())).isEmpty();
	}

	@Test
	void insufficientStockAtCheckoutReturnsConflictAndRollsBackAllStockAndOrderChanges() throws Exception {
		Product firstItem = saveProduct("Studio Headphones", "129.00", 5, "Electronics");
		Product secondItem = saveProduct("Table Lamp", "95.00", 4, "Home & Living");
		String aliceBearer = bearerFor(customerA);

		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":2}
								""".formatted(firstItem.getId())))
				.andExpect(status().isOk());

		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":3}
								""".formatted(secondItem.getId())))
				.andExpect(status().isOk());

		// Reduce secondItem stock behind the scenes so firstItem passes check and secondItem fails
		secondItem.setStock(1);
		productRepository.save(secondItem);

		mockMvc.perform(post("/api/orders/checkout")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(checkoutPayload("CASH_ON_DELIVERY", null)))
				.andExpect(status().isConflict());

		// Full rollback: firstItem stock untouched, no order saved, cart items remain intact
		assertThat(productRepository.findById(firstItem.getId()).orElseThrow().getStock()).isEqualTo(5);
		assertThat(productRepository.findById(secondItem.getId()).orElseThrow().getStock()).isEqualTo(1);
		assertThat(orderRepository.count()).isZero();
		assertThat(cartItemRepository.findByUserIdOrderByCreatedAtAsc(customerA.getId())).hasSize(2);
	}

	@Test
	void concurrentCheckoutForLastUnitPreventsOverselling() throws Exception {
		Product lastUnit = saveProduct("Limited Watch", "145.00", 1, "Accessories");
		String aliceBearer = bearerFor(customerA);
		String bobBearer = bearerFor(customerB);

		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(lastUnit.getId())))
				.andExpect(status().isOk());

		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, bobBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(lastUnit.getId())))
				.andExpect(status().isOk());

		ExecutorService pool = Executors.newFixedThreadPool(2);
		CountDownLatch ready = new CountDownLatch(2);
		CountDownLatch start = new CountDownLatch(1);

		Callable<Integer> aliceCheckout = () -> {
			ready.countDown();
			start.await(5, TimeUnit.SECONDS);
			return mockMvc.perform(post("/api/orders/checkout")
							.header(HttpHeaders.AUTHORIZATION, aliceBearer)
							.contentType(MediaType.APPLICATION_JSON)
							.content(checkoutPayload("CASH_ON_DELIVERY", null)))
					.andReturn()
					.getResponse()
					.getStatus();
		};
		Callable<Integer> bobCheckout = () -> {
			ready.countDown();
			start.await(5, TimeUnit.SECONDS);
			return mockMvc.perform(post("/api/orders/checkout")
							.header(HttpHeaders.AUTHORIZATION, bobBearer)
							.contentType(MediaType.APPLICATION_JSON)
							.content(checkoutPayload("CASH_ON_DELIVERY", null)))
					.andReturn()
					.getResponse()
					.getStatus();
		};

		Future<Integer> futureA = pool.submit(aliceCheckout);
		Future<Integer> futureB = pool.submit(bobCheckout);
		assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
		start.countDown();

		List<Integer> statuses = new ArrayList<>();
		statuses.add(futureA.get(15, TimeUnit.SECONDS));
		statuses.add(futureB.get(15, TimeUnit.SECONDS));
		pool.shutdown();

		assertThat(statuses).containsExactlyInAnyOrder(201, 409);
		assertThat(productRepository.findById(lastUnit.getId()).orElseThrow().getStock()).isEqualTo(0);
		assertThat(orderRepository.count()).isEqualTo(1L);
	}

	@Test
	void orderHistoryAndLookupEnforceOwnershipAndAdminAccess() throws Exception {
		Product item = saveProduct("Canvas Tote", "48.00", 10, "Fashion");
		String aliceBearer = bearerFor(customerA);
		String bobBearer = bearerFor(customerB);
		String adminBearer = bearerFor(admin);

		String aliceOrder1 = placeSingleItemOrder(aliceBearer, item.getId(), 1);
		String bobOrder = placeSingleItemOrder(bobBearer, item.getId(), 2);

		// Alice only sees her own order in /my
		mockMvc.perform(get("/api/orders/my").header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].orderNumber").value(aliceOrder1))
				.andExpect(jsonPath("$[0].items[0].productName").value("Canvas Tote"));

		// Alice can view her own order, gets 404 on Bob's order and nonexistent order
		mockMvc.perform(get("/api/orders/" + aliceOrder1).header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderNumber").value(aliceOrder1));

		mockMvc.perform(get("/api/orders/" + bobOrder).header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isNotFound());

		mockMvc.perform(get("/api/orders/SS-NONEXISTENT").header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isNotFound());

		// Admin can view Bob's order and list all orders
		mockMvc.perform(get("/api/orders/" + bobOrder).header(HttpHeaders.AUTHORIZATION, adminBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderNumber").value(bobOrder));

		mockMvc.perform(get("/api/admin/orders").header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/admin/orders").header(HttpHeaders.AUTHORIZATION, adminBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2));

		mockMvc.perform(get("/api/admin/orders?status=PROCESSING").header(HttpHeaders.AUTHORIZATION, adminBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2));

		mockMvc.perform(get("/api/admin/orders?status=INVALID").header(HttpHeaders.AUTHORIZATION, adminBearer))
				.andExpect(status().isBadRequest());
	}

	@Test
	void adminOrderStatusTransitionsAndCancellationRestoreStockOnce() throws Exception {
		Product speaker = saveProduct("Bluetooth Speaker", "89.00", 5, "Electronics");
		String aliceBearer = bearerFor(customerA);
		String adminBearer = bearerFor(admin);

		String cancellableOrder = placeSingleItemOrder(aliceBearer, speaker.getId(), 2);
		String deliveredOrder = placeSingleItemOrder(aliceBearer, speaker.getId(), 1);
		assertThat(productRepository.findById(speaker.getId()).orElseThrow().getStock()).isEqualTo(2);

		// Customer cannot update status
		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, aliceBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isForbidden());

		// PROCESSING -> SHIPPED succeeds; SHIPPED -> PROCESSING rejected (409)
		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("SHIPPED"));

		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"PROCESSING\"}"))
				.andExpect(status().isConflict());

		// SHIPPED -> CANCELLED restores stock from 2 back to 4
		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"CANCELLED\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"));
		assertThat(productRepository.findById(speaker.getId()).orElseThrow().getStock()).isEqualTo(4);

		// Repeating CANCELLED is idempotent and does NOT restore stock twice
		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"CANCELLED\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"));
		assertThat(productRepository.findById(speaker.getId()).orElseThrow().getStock()).isEqualTo(4);

		// Cancelled order cannot be reopened
		mockMvc.perform(put("/api/admin/orders/" + cancellableOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isConflict());

		// Delivered order cannot be modified or cancelled
		mockMvc.perform(put("/api/admin/orders/" + deliveredOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"DELIVERED\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("DELIVERED"));

		mockMvc.perform(put("/api/admin/orders/" + deliveredOrder + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"CANCELLED\"}"))
				.andExpect(status().isConflict());
		assertThat(productRepository.findById(speaker.getId()).orElseThrow().getStock()).isEqualTo(4);
	}

	@Test
	void deletingProductClearsCartReferencesAndPreservesOrderItemSnapshots() throws Exception {
		Product faceCream = saveProduct("Cloud Face Cream", "42.00", 8, "Beauty");
		String aliceBearer = bearerFor(customerA);
		String bobBearer = bearerFor(customerB);
		String adminBearer = bearerFor(admin);

		// Alice places an order containing faceCream
		String aliceOrderNumber = placeSingleItemOrder(aliceBearer, faceCream.getId(), 2);

		// Bob holds faceCream in his active cart
		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, bobBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":1}
								""".formatted(faceCream.getId())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(1));

		// Admin deletes faceCream safely
		mockMvc.perform(delete("/api/products/" + faceCream.getId())
						.header(HttpHeaders.AUTHORIZATION, adminBearer))
				.andExpect(status().isNoContent());

		assertThat(productRepository.findById(faceCream.getId())).isEmpty();
		assertThat(cartItemRepository.findByUserIdOrderByCreatedAtAsc(customerB.getId())).isEmpty();

		// Bob's cart API returns empty
		mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bobBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itemCount").value(0));

		// Alice's historical order remains intact with productId = null and full snapshot fields
		mockMvc.perform(get("/api/orders/" + aliceOrderNumber)
						.header(HttpHeaders.AUTHORIZATION, aliceBearer))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items[0].productId").value((Object) null))
				.andExpect(jsonPath("$.items[0].productName").value("Cloud Face Cream"))
				.andExpect(jsonPath("$.items[0].category").value("Beauty"))
				.andExpect(jsonPath("$.items[0].unitPrice").value(42.00))
				.andExpect(jsonPath("$.items[0].quantity").value(2))
				.andExpect(jsonPath("$.items[0].lineTotal").value(84.00));

		Order storedOrder = orderRepository.findByOrderNumber(aliceOrderNumber).orElseThrow();
		assertThat(orderItemRepository.findAll()).hasSize(1);
		assertThat(storedOrder.getItems().get(0).getProduct()).isNull();

		// Cancelling an order whose product was already deleted does not crash
		mockMvc.perform(put("/api/admin/orders/" + aliceOrderNumber + "/status")
						.header(HttpHeaders.AUTHORIZATION, adminBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"CANCELLED\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"));
	}

	private String placeSingleItemOrder(String bearer, Long productId, int quantity) throws Exception {
		mockMvc.perform(post("/api/cart/items")
						.header(HttpHeaders.AUTHORIZATION, bearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"productId":%d,"quantity":%d}
								""".formatted(productId, quantity)))
				.andExpect(status().isOk());

		MvcResult result = mockMvc.perform(post("/api/orders/checkout")
						.header(HttpHeaders.AUTHORIZATION, bearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content(checkoutPayload("CASH_ON_DELIVERY", null)))
				.andExpect(status().isCreated())
				.andReturn();

		return JsonPath.read(result.getResponse().getContentAsString(), "$.orderNumber");
	}
}
