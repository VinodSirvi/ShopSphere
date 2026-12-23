package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.demo.config.AdminBootstrapRunner;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.repository.UserRepository;

class AdminBootstrapRunnerTest {

	private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

	@Test
	void skipsWhenEnvVarsAreUnset() {
		UserRepository repo = mock(UserRepository.class);
		AdminBootstrapRunner runner = new AdminBootstrapRunner(repo, passwordEncoder, "", "", "Admin", "");

		runner.run(null);

		verify(repo, never()).save(any());
	}

	@Test
	void failsWhenOnlyEmailIsSet() {
		UserRepository repo = mock(UserRepository.class);
		AdminBootstrapRunner runner = new AdminBootstrapRunner(repo, passwordEncoder, "admin@example.com", "", "Admin", "");

		assertThatThrownBy(() -> runner.run(null))
				.isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("ADMIN_EMAIL");
	}

	@Test
	void createsAdminWithBcryptPasswordWhenMissing() {
		UserRepository repo = mock(UserRepository.class);
		when(repo.findByEmail("admin@example.com")).thenReturn(Optional.empty());

		AdminBootstrapRunner runner = new AdminBootstrapRunner(
				repo,
				passwordEncoder,
				"  ADMIN@Example.com ",
				"StrongPass#2026",
				"ShopSphere Admin",
				"9876543210"
		);

		runner.run(null);

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(repo).save(captor.capture());
		User saved = captor.getValue();
		assertThat(saved.getEmail()).isEqualTo("admin@example.com");
		assertThat(saved.getRole()).isEqualTo(Role.ADMIN);
		assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPass#2026");
		assertThat(passwordEncoder.matches("StrongPass#2026", saved.getPasswordHash())).isTrue();
	}

	@Test
	void refusesToPromoteExistingCustomerAccount() {
		UserRepository repo = mock(UserRepository.class);
		User existingCustomer = new User();
		existingCustomer.setEmail("admin@example.com");
		existingCustomer.setRole(Role.CUSTOMER);
		when(repo.findByEmail("admin@example.com")).thenReturn(Optional.of(existingCustomer));

		AdminBootstrapRunner runner = new AdminBootstrapRunner(
				repo,
				passwordEncoder,
				"admin@example.com",
				"StrongPass#2026",
				"ShopSphere Admin",
				""
		);

		runner.run(null);

		assertThat(existingCustomer.getRole()).isEqualTo(Role.CUSTOMER);
		verify(repo, never()).save(any());
	}

	@Test
	void isIdempotentWhenAdminAlreadyExists() {
		UserRepository repo = mock(UserRepository.class);
		User existingAdmin = new User();
		existingAdmin.setEmail("admin@example.com");
		existingAdmin.setRole(Role.ADMIN);
		when(repo.findByEmail("admin@example.com")).thenReturn(Optional.of(existingAdmin));

		AdminBootstrapRunner runner = new AdminBootstrapRunner(
				repo,
				passwordEncoder,
				"admin@example.com",
				"StrongPass#2026",
				"ShopSphere Admin",
				""
		);

		runner.run(null);

		verify(repo, never()).save(any());
	}
}
