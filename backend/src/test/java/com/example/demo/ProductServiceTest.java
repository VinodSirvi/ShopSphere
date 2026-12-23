package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.entity.Product;
import com.example.demo.repository.CartItemRepository;
import com.example.demo.repository.OrderItemRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.service.ProductService;

class ProductServiceTest {

	private ProductRepository productRepository;
	private CartItemRepository cartItemRepository;
	private OrderItemRepository orderItemRepository;
	private ProductService productService;

	@BeforeEach
	void setUp() {
		productRepository = mock(ProductRepository.class);
		cartItemRepository = mock(CartItemRepository.class);
		orderItemRepository = mock(OrderItemRepository.class);
		productService = new ProductService(productRepository, cartItemRepository, orderItemRepository);
	}

	@Test
	void deleteProductThrowsNotFoundAndSkipsCleanupWhenMissing() {
		when(productRepository.findById(404L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> productService.deleteProduct(404L))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.NOT_FOUND);

		verify(cartItemRepository, never()).deleteByProductId(any());
		verify(orderItemRepository, never()).detachProductByProductId(any());
		verify(productRepository, never()).delete(any());
	}

	@Test
	void deleteProductDeletesCartItemsDetachesOrderItemsAndDeletesProduct() {
		Product product = new Product();
		product.setName("Ceramic Vase");
		product.setDescription("Minimal matte vase");
		product.setPrice(new BigDecimal("55.00"));
		product.setCategory("Home & Living");
		product.setStock(5);

		when(productRepository.findById(7L)).thenReturn(Optional.of(product));
		when(orderItemRepository.detachProductByProductId(7L)).thenReturn(2);

		productService.deleteProduct(7L);

		InOrder order = inOrder(productRepository, cartItemRepository, orderItemRepository);
		order.verify(productRepository).findById(7L);
		order.verify(cartItemRepository).deleteByProductId(7L);
		order.verify(orderItemRepository).detachProductByProductId(7L);
		order.verify(productRepository).delete(product);
		order.verifyNoMoreInteractions();
	}

	@Test
	void deleteProductAndDetachMethodCarryTransactionalAndModifyingMetadata() throws NoSuchMethodException {
		Method deleteMethod = ProductService.class.getMethod("deleteProduct", Long.class);
		assertThat(deleteMethod.getAnnotation(Transactional.class)).isNotNull();

		Method detachMethod = OrderItemRepository.class.getMethod("detachProductByProductId", Long.class);
		Transactional tx = detachMethod.getAnnotation(Transactional.class);
		Modifying modifying = detachMethod.getAnnotation(Modifying.class);
		Query query = detachMethod.getAnnotation(Query.class);

		assertThat(tx).isNotNull();
		assertThat(modifying).isNotNull();
		assertThat(modifying.clearAutomatically()).isTrue();
		assertThat(modifying.flushAutomatically()).isTrue();
		assertThat(query).isNotNull();
		assertThat(query.value()).contains("OrderItem", "set", "product = null");
	}
}
