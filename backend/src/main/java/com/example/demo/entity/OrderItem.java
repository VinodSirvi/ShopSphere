package com.example.demo.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Entity
@Table(
		name = "order_items",
		indexes = {
				@Index(name = "idx_order_items_order", columnList = "order_id"),
				@Index(name = "idx_order_items_product", columnList = "product_id")
		}
)
public class OrderItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false, foreignKey = @ForeignKey(name = "fk_order_items_order"))
	private Order order;

	@ManyToOne(fetch = FetchType.LAZY, optional = true)
	@JoinColumn(name = "product_id", nullable = true, foreignKey = @ForeignKey(name = "fk_order_items_product"))
	private Product product;

	@NotBlank
	@Size(max = 255)
	@Column(name = "product_name", nullable = false, length = 255, updatable = false)
	private String productName;

	@NotBlank
	@Size(max = 100)
	@Column(nullable = false, length = 100, updatable = false)
	private String category;

	@Size(max = 255)
	@Column(name = "image_url", length = 255, updatable = false)
	private String imageUrl;

	@NotNull
	@DecimalMin("0.00")
	@Column(name = "unit_price", nullable = false, precision = 10, scale = 2, updatable = false)
	private BigDecimal unitPrice;

	@NotNull
	@Min(1)
	@Column(nullable = false, updatable = false)
	private Integer quantity;

	@NotNull
	@DecimalMin("0.00")
	@Column(name = "line_total", nullable = false, precision = 10, scale = 2, updatable = false)
	private BigDecimal lineTotal;

	protected OrderItem() {
	}

	public OrderItem(
			Order order,
			Product product,
			String productName,
			String category,
			String imageUrl,
			BigDecimal unitPrice,
			Integer quantity,
			BigDecimal lineTotal
	) {
		this.order = order;
		this.product = product;
		this.productName = productName;
		this.category = category;
		this.imageUrl = imageUrl;
		this.unitPrice = unitPrice;
		this.quantity = quantity;
		this.lineTotal = lineTotal;
	}

	public Long getId() {
		return id;
	}

	public Order getOrder() {
		return order;
	}

	void setOrder(Order order) {
		this.order = order;
	}

	public Product getProduct() {
		return product;
	}

	public void setProduct(Product product) {
		this.product = product;
	}

	public String getProductName() {
		return productName;
	}

	public String getCategory() {
		return category;
	}

	public String getImageUrl() {
		return imageUrl;
	}

	public BigDecimal getUnitPrice() {
		return unitPrice;
	}

	public Integer getQuantity() {
		return quantity;
	}

	public BigDecimal getLineTotal() {
		return lineTotal;
	}
}
