package com.example.demo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.UserResponse;
import com.example.demo.service.AuthService;

@RestController
@RequestMapping("/api/admin")
public class AdminCustomerController {

	private final AuthService authService;

	public AdminCustomerController(AuthService authService) {
		this.authService = authService;
	}

	@GetMapping("/customers")
	public ResponseEntity<List<UserResponse>> getCustomers() {
		return ResponseEntity.ok(
				authService.getCustomers().stream()
						.map(UserResponse::from)
						.toList()
		);
	}
}
