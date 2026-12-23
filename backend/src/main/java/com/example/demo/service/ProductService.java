package com.example.demo.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.entity.Product;
import com.example.demo.repository.ProductRepository;

@Service
public class ProductService {

	private final ProductRepository productRepository;

	public ProductService(ProductRepository productRepository) {
		this.productRepository = productRepository;
	}

	public Product createProduct(Product product) {
		return productRepository.save(product);
	}

	public List<Product> getAllProducts() {
		return productRepository.findAll();
	}

	public Product getProductById(Long id) {
		return productRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
	}

	public Product updateProduct(Long id, Product updatedProduct) {
		Product product = getProductById(id);
		product.setName(updatedProduct.getName());
		product.setDescription(updatedProduct.getDescription());
		product.setPrice(updatedProduct.getPrice());
		product.setImageUrl(updatedProduct.getImageUrl());
		product.setCategory(updatedProduct.getCategory());
		product.setStock(updatedProduct.getStock());
		product.setDiscount(updatedProduct.getDiscount());
		product.setRating(updatedProduct.getRating());
		return productRepository.save(product);
	}

	public void deleteProduct(Long id) {
		productRepository.delete(getProductById(id));
	}
}
