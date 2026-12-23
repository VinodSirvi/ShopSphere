package com.example.demo.dto;

import com.example.demo.entity.PaymentMethod;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
		@NotBlank(message = "Enter your full name.")
		@Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
		String fullName,

		@NotBlank(message = "Enter a valid email address.")
		@Email(message = "Enter a valid email address.")
		@Size(max = 254, message = "Email address is too long.")
		String email,

		@NotBlank(message = "Enter a valid 10-digit mobile number.")
		@Size(max = 20, message = "Phone number is too long.")
		String phone,

		@NotBlank(message = "Enter your street address.")
		@Size(max = 255, message = "Address is too long.")
		String address,

		@NotBlank(message = "Enter your city.")
		@Size(max = 100, message = "City is too long.")
		String city,

		@NotBlank(message = "Enter your state.")
		@Size(max = 100, message = "State is too long.")
		String state,

		@NotBlank(message = "Enter a valid 6-digit PIN code.")
		@Pattern(regexp = "^\\d{6}$", message = "Enter a valid 6-digit PIN code.")
		String pinCode,

		@NotBlank(message = "Enter your country.")
		@Size(max = 100, message = "Country is too long.")
		String country,

		@NotNull(message = "Select a payment method.")
		PaymentMethod paymentMethod,

		@Size(max = 32, message = "Promo code is too long.")
		String promoCode
) {
}
