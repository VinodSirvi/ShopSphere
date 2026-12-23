package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.demo.entity.Order;
import com.example.demo.entity.OrderStatus;

import jakarta.persistence.LockModeType;

public interface OrderRepository extends JpaRepository<Order, Long> {

	@EntityGraph(attributePaths = "items")
	List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

	@EntityGraph(attributePaths = "items")
	Optional<Order> findByOrderNumber(String orderNumber);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select o from Order o where o.orderNumber = :orderNumber")
	Optional<Order> findByOrderNumberForUpdate(@Param("orderNumber") String orderNumber);

	@EntityGraph(attributePaths = "items")
	Optional<Order> findByOrderNumberAndUserId(String orderNumber, Long userId);

	boolean existsByOrderNumber(String orderNumber);

	@EntityGraph(attributePaths = "items")
	List<Order> findAllByOrderByCreatedAtDesc();

	@EntityGraph(attributePaths = "items")
	List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);
}
