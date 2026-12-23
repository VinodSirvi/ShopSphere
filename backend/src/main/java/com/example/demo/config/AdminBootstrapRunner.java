package com.example.demo.config;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.UserRepository;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final String adminEmail;
	private final String adminPassword;
	private final String adminName;
	private final String adminPhone;

	public AdminBootstrapRunner(
			UserRepository userRepository,
			PasswordEncoder passwordEncoder,
			@Value("${app.admin.email:}") String adminEmail,
			@Value("${app.admin.password:}") String adminPassword,
			@Value("${app.admin.name:ShopSphere Admin}") String adminName,
			@Value("${app.admin.phone:}") String adminPhone
	) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.adminEmail = adminEmail;
		this.adminPassword = adminPassword;
		this.adminName = adminName;
		this.adminPhone = adminPhone;
	}

	@Override
	public void run(ApplicationArguments args) {
		boolean emailBlank = adminEmail == null || adminEmail.isBlank();
		boolean passwordBlank = adminPassword == null || adminPassword.isBlank();

		if (emailBlank && passwordBlank) {
			log.info("ADMIN_EMAIL and ADMIN_PASSWORD are not set; skipping admin bootstrap.");
			return;
		}
		if (emailBlank || passwordBlank) {
			throw new IllegalStateException("Both ADMIN_EMAIL and ADMIN_PASSWORD must be set to bootstrap an admin account.");
		}
		if (adminPassword.length() < 8 || adminPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new IllegalStateException("ADMIN_PASSWORD must be between 8 characters and 72 UTF-8 bytes.");
		}

		String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
		var existing = userRepository.findByEmail(normalizedEmail);
		if (existing.isPresent()) {
			if (existing.get().getRole() == Role.ADMIN) {
				log.info("Configured admin account already exists.");
			} else {
				log.warn("Configured ADMIN_EMAIL already belongs to a CUSTOMER account; refusing automatic role promotion.");
			}
			return;
		}

		User admin = new User();
		admin.setName(adminName == null || adminName.isBlank() ? "ShopSphere Admin" : adminName.trim());
		admin.setEmail(normalizedEmail);
		admin.setPhone(adminPhone == null || adminPhone.isBlank() ? null : adminPhone.trim());
		admin.setPasswordHash(passwordEncoder.encode(adminPassword));
		admin.setRole(Role.ADMIN);
		userRepository.save(admin);
		log.info("Bootstrapped configured ADMIN account.");
	}
}
