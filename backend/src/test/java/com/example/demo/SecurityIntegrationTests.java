package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.demo.config.SecurityConfig;
import com.example.demo.controller.AdminCustomerController;
import com.example.demo.controller.AuthController;
import com.example.demo.controller.ProductController;
import com.example.demo.entity.Product;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.exception.GlobalExceptionHandler;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.AuthService;
import com.example.demo.service.CustomUserDetailsService;
import com.example.demo.service.JwtService;
import com.example.demo.service.ProductService;

import jakarta.servlet.http.Cookie;

@WebMvcTest(controllers = {AuthController.class, ProductController.class, AdminCustomerController.class})
@Import({
		SecurityConfig.class,
		AuthService.class,
		CustomUserDetailsService.class,
		JwtService.class,
		GlobalExceptionHandler.class
})
class SecurityIntegrationTests {

	private static final String TEST_JWT_SECRET = generateSecret();

	private static String generateSecret() {
		byte[] bytes = new byte[32];
		new SecureRandom().nextBytes(bytes);
		return Base64.getEncoder().encodeToString(bytes);
	}

	@DynamicPropertySource
	static void registerProperties(DynamicPropertyRegistry registry) {
		registry.add("app.jwt.secret", () -> TEST_JWT_SECRET);
		registry.add("app.jwt.cookie-secure", () -> "false");
	}

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	@MockitoBean
	private UserRepository userRepository;

	@MockitoBean
	private ProductService productService;

	private User customer;
	private User admin;

	@BeforeEach
	void setUp() throws Exception {
		customer = buildUser(1L, "Maya Customer", "maya@example.com", "9876543210", Role.CUSTOMER, "Customer#123");
		admin = buildUser(2L, "Shop Admin", "admin@example.com", "9999999999", Role.ADMIN, "Admin#12345");
		when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
		when(userRepository.findById(2L)).thenReturn(Optional.of(admin));
		when(userRepository.findByEmail("maya@example.com")).thenReturn(Optional.of(customer));
		when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));
		when(userRepository.findByRoleOrderByCreatedAtDesc(Role.CUSTOMER)).thenReturn(List.of(customer));
	}

	private User buildUser(Long id, String name, String email, String phone, Role role, String rawPassword)
			throws Exception {
		User user = new User();
		Field idField = User.class.getDeclaredField("id");
		idField.setAccessible(true);
		idField.set(user, id);
		user.setName(name);
		user.setEmail(email);
		user.setPhone(phone);
		user.setRole(role);
		user.setPasswordHash(passwordEncoder.encode(rawPassword));
		user.setCreatedAt(Instant.now());
		return user;
	}

	private Product buildProduct() {
		Product product = new Product();
		product.setName("Studio Mug");
		product.setDescription("Hand-thrown ceramic mug.");
		product.setPrice(new BigDecimal("24.00"));
		product.setCategory("Home & Living");
		product.setStock(10);
		product.setDiscount(BigDecimal.ZERO);
		product.setRating(4.8);
		return product;
	}

	@Test
	void productsGetIsPublicEvenWithInvalidAuthCookie() throws Exception {
		when(productService.getAllProducts()).thenReturn(List.of(buildProduct()));

		mockMvc.perform(get("/api/products")
						.cookie(new Cookie("shopsphere_auth", "not-a-valid-jwt")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("Studio Mug"));
	}

	@Test
	void registerAlwaysAssignsCustomerRoleAndHashesPassword() throws Exception {
		when(userRepository.existsByEmail("newuser@example.com")).thenReturn(false);
		ArgumentCaptor<User> savedCaptor = ArgumentCaptor.forClass(User.class);
		when(userRepository.save(savedCaptor.capture())).thenAnswer(invocation -> {
			User user = invocation.getArgument(0);
			Field idField = User.class.getDeclaredField("id");
			idField.setAccessible(true);
			idField.set(user, 99L);
			user.setCreatedAt(Instant.now());
			return user;
		});

		String body = """
				{
					"name": "New Shopper",
					"email": "NewUser@Example.com",
					"phone": "98765 43210",
					"password": "StrongPassword#1",
					"role": "ADMIN",
					"remember": false
				}
				""";

		mockMvc.perform(post("/api/auth/register")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isCreated())
				.andExpect(header().exists(HttpHeaders.SET_COOKIE))
				.andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.containsString("HttpOnly")))
				.andExpect(jsonPath("$.user.email").value("newuser@example.com"))
				.andExpect(jsonPath("$.user.role").value("CUSTOMER"))
				.andExpect(jsonPath("$.user.passwordHash").doesNotExist());

		User saved = savedCaptor.getValue();
		assertThat(saved.getRole()).isEqualTo(Role.CUSTOMER);
		assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPassword#1");
		assertThat(passwordEncoder.matches("StrongPassword#1", saved.getPasswordHash())).isTrue();
	}

	@Test
	void loginSucceedsAndReturnsHttpOnlyCookieAndRejectsBadPasswordGenerically() throws Exception {
		String validLogin = """
				{"email":"maya@example.com","password":"Customer#123","remember":true}
				""";
		mockMvc.perform(post("/api/auth/login")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content(validLogin))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.containsString("shopsphere_auth=")))
				.andExpect(header().string(HttpHeaders.SET_COOKIE, org.hamcrest.Matchers.containsString("HttpOnly")))
				.andExpect(jsonPath("$.user.role").value("CUSTOMER"));

		String badLogin = """
				{"email":"maya@example.com","password":"WrongPassword","remember":false}
				""";
		mockMvc.perform(post("/api/auth/login")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content(badLogin))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid email or password."));
	}

	@Test
	void productWritesRequireAdminRole() throws Exception {
		String payload = """
				{
					"name": "Ceramic Vase",
					"description": "Minimal matte vase",
					"price": 55.00,
					"category": "Home & Living",
					"stock": 8,
					"discount": 0,
					"rating": 4.7
				}
				""";
		when(productService.createProduct(any(Product.class))).thenReturn(buildProduct());

		// Unauthenticated with CSRF -> 401
		mockMvc.perform(post("/api/products")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isUnauthorized());

		// CUSTOMER via cookie -> 403
		String customerToken = jwtService.generateToken(customer, false);
		mockMvc.perform(post("/api/products")
						.with(csrf())
						.cookie(new Cookie("shopsphere_auth", customerToken))
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isForbidden());

		// CUSTOMER via Bearer header -> 403
		mockMvc.perform(delete("/api/products/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + customerToken))
				.andExpect(status().isForbidden());

		// ADMIN via cookie + CSRF -> 201
		String adminToken = jwtService.generateToken(admin, false);
		mockMvc.perform(post("/api/products")
						.with(csrf())
						.cookie(new Cookie("shopsphere_auth", adminToken))
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isCreated());

		// ADMIN via Bearer header -> 204
		mockMvc.perform(delete("/api/products/1")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
				.andExpect(status().isNoContent());
	}

	@Test
	void authMeAndAdminCustomersEnforceLiveDatabaseAuth() throws Exception {
		String customerToken = jwtService.generateToken(customer, false);
		String adminToken = jwtService.generateToken(admin, false);

		mockMvc.perform(get("/api/auth/me"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/auth/me")
						.cookie(new Cookie("shopsphere_auth", customerToken)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.user.email").value("maya@example.com"))
				.andExpect(jsonPath("$.user.role").value("CUSTOMER"));

		mockMvc.perform(get("/api/admin/customers")
						.cookie(new Cookie("shopsphere_auth", customerToken)))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/admin/customers")
						.cookie(new Cookie("shopsphere_auth", adminToken)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].email").value("maya@example.com"))
				.andExpect(jsonPath("$[0].passwordHash").doesNotExist());

		// Deleted user loses access immediately
		when(userRepository.findById(1L)).thenReturn(Optional.empty());
		mockMvc.perform(get("/api/auth/me")
						.cookie(new Cookie("shopsphere_auth", customerToken)))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void cartOrderAndAdminOrderEndpointsEnforceAuthAndAdminRole() throws Exception {
		String customerToken = jwtService.generateToken(customer, false);

		mockMvc.perform(get("/api/cart"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(post("/api/cart/items")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"productId\":1,\"quantity\":1}"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/orders/my"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(post("/api/orders/checkout")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/admin/orders"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(put("/api/admin/orders/SS-TEST123/status")
						.with(csrf())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/admin/orders")
						.cookie(new Cookie("shopsphere_auth", customerToken)))
				.andExpect(status().isForbidden());

		mockMvc.perform(put("/api/admin/orders/SS-TEST123/status")
						.with(csrf())
						.cookie(new Cookie("shopsphere_auth", customerToken))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isForbidden());

		mockMvc.perform(put("/api/admin/orders/SS-TEST123/status")
						.header(HttpHeaders.AUTHORIZATION, "Bearer " + customerToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"status\":\"SHIPPED\"}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void corsPreflightAllowsConfiguredFrontendOriginWithCredentials() throws Exception {
		mockMvc.perform(options("/api/products")
						.header(HttpHeaders.ORIGIN, "http://localhost:5173")
						.header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
						.header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Content-Type,X-XSRF-TOKEN"))
				.andExpect(status().isOk())
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"))
				.andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
	}
}
