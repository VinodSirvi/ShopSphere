package com.example.demo.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Entity
@Table(
		name = "orders",
		uniqueConstraints = {
				@UniqueConstraint(name = "uk_orders_order_number", columnNames = "order_number")
		},
		indexes = {
				@Index(name = "idx_orders_user_created_at", columnList = "user_id, created_at"),
				@Index(name = "idx_orders_status_created_at", columnList = "status, created_at")
		}
)
public class Order {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 32)
	@Column(name = "order_number", nullable = false, length = 32, updatable = false)
	private String orderNumber;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_orders_user"))
	private User user;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private OrderStatus status;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "payment_method", nullable = false, length = 30)
	private PaymentMethod paymentMethod;

	@Size(max = 32)
	@Column(name = "promo_code", length = 32)
	private String promoCode;

	@NotNull
	@DecimalMin("0.00")
	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal subtotal;

	@NotNull
	@DecimalMin("0.00")
	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal shipping;

	@NotNull
	@DecimalMin("0.00")
	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal discount;

	@NotNull
	@DecimalMin("0.00")
	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal total;

	@NotBlank
	@Size(max = 100)
	@Column(name = "shipping_full_name", nullable = false, length = 100)
	private String shippingFullName;

	@NotBlank
	@Email
	@Size(max = 254)
	@Column(name = "shipping_email", nullable = false, length = 254)
	private String shippingEmail;

	@NotBlank
	@Size(max = 20)
	@Column(name = "shipping_phone", nullable = false, length = 20)
	private String shippingPhone;

	@NotBlank
	@Size(max = 255)
	@Column(name = "shipping_address", nullable = false, length = 255)
	private String shippingAddress;

	@NotBlank
	@Size(max = 100)
	@Column(name = "shipping_city", nullable = false, length = 100)
	private String shippingCity;

	@NotBlank
	@Size(max = 100)
	@Column(name = "shipping_state", nullable = false, length = 100)
	private String shippingState;

	@NotBlank
	@Size(max = 12)
	@Column(name = "shipping_pin_code", nullable = false, length = 12)
	private String shippingPinCode;

	@NotBlank
	@Size(max = 100)
	@Column(name = "shipping_country", nullable = false, length = 100)
	private String shippingCountry;

	@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<OrderItem> items = new ArrayList<>();

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	public Order() {
	}

	public static String generateOrderNumber() {
		String randomPart = UUID.randomUUID()
				.toString()
				.replace("-", "")
				.substring(0, 12)
				.toUpperCase(Locale.ROOT);
		return "SS-" + randomPart;
	}

	@PrePersist
	void onCreate() {
		Instant now = Instant.now();
		if (this.orderNumber == null || this.orderNumber.isBlank()) {
			this.orderNumber = generateOrderNumber();
		}
		if (this.status == null) {
			this.status = OrderStatus.PROCESSING;
		}
		if (this.createdAt == null) {
			this.createdAt = now;
		}
		this.updatedAt = now;
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = Instant.now();
	}

	public void addItem(OrderItem item) {
		items.add(item);
		item.setOrder(this);
	}

	public Long getId() {
		return id;
	}

	public String getOrderNumber() {
		return orderNumber;
	}

	public void setOrderNumber(String orderNumber) {
		this.orderNumber = orderNumber;
	}

	public User getUser() {
		return user;
	}

	public void setUser(User user) {
		this.user = user;
	}

	public OrderStatus getStatus() {
		return status;
	}

	public void setStatus(OrderStatus status) {
		this.status = status;
	}

	public PaymentMethod getPaymentMethod() {
		return paymentMethod;
	}

	public void setPaymentMethod(PaymentMethod paymentMethod) {
		this.paymentMethod = paymentMethod;
	}

	public String getPromoCode() {
		return promoCode;
	}

	public void setPromoCode(String promoCode) {
		this.promoCode = promoCode;
	}

	public BigDecimal getSubtotal() {
		return subtotal;
	}

	public void setSubtotal(BigDecimal subtotal) {
		this.subtotal = subtotal;
	}

	public BigDecimal getShipping() {
		return shipping;
	}

	public void setShipping(BigDecimal shipping) {
		this.shipping = shipping;
	}

	public BigDecimal getDiscount() {
		return discount;
	}

	public void setDiscount(BigDecimal discount) {
		this.discount = discount;
	}

	public BigDecimal getTotal() {
		return total;
	}

	public void setTotal(BigDecimal total) {
		this.total = total;
	}

	public String getShippingFullName() {
		return shippingFullName;
	}

	public void setShippingFullName(String shippingFullName) {
		this.shippingFullName = shippingFullName;
	}

	public String getShippingEmail() {
		return shippingEmail;
	}

	public void setShippingEmail(String shippingEmail) {
		this.shippingEmail = shippingEmail;
	}

	public String getShippingPhone() {
		return shippingPhone;
	}

	public void setShippingPhone(String shippingPhone) {
		this.shippingPhone = shippingPhone;
	}

	public String getShippingAddress() {
		return shippingAddress;
	}

	public void setShippingAddress(String shippingAddress) {
		this.shippingAddress = shippingAddress;
	}

	public String getShippingCity() {
		return shippingCity;
	}

	public void setShippingCity(String shippingCity) {
		this.shippingCity = shippingCity;
	}

	public String getShippingState() {
		return shippingState;
	}

	public void setShippingState(String shippingState) {
		this.shippingState = shippingState;
	}

	public String getShippingPinCode() {
		return shippingPinCode;
	}

	public void setShippingPinCode(String shippingPinCode) {
		this.shippingPinCode = shippingPinCode;
	}

	public String getShippingCountry() {
		return shippingCountry;
	}

	public void setShippingCountry(String shippingCountry) {
		this.shippingCountry = shippingCountry;
	}

	public List<OrderItem> getItems() {
		return Collections.unmodifiableList(items);
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
