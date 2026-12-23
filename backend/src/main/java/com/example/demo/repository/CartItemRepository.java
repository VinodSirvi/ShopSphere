package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.CartItem;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

	List<CartItem> findByUserIdOrderByCreatedAtAsc(Long userId);

	@EntityGraph(attributePaths = "product")
	List<CartItem> findWithProductByUserIdOrderByCreatedAtAsc(Long userId);

	Optional<CartItem> findByUserIdAndProductId(Long userId, Long productId);

	void deleteByUserIdAndProductId(Long userId, Long productId);

	void deleteByUserId(Long userId);

	void deleteByProductId(Long productId);
}
