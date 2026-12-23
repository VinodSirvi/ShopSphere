# ShopSphere Database Documentation

This folder documents the MySQL database schema and optional product seed data for **ShopSphere**.

## Folder Contents

- [`schema.sql`](./schema.sql) — Non-destructive DDL reference for the `shopsphere` schema (`products`, `users`, `cart_items`, `orders`, `order_items`), including primary keys, foreign keys, indexes, and unique constraints.
- [`sample-data.sql`](./sample-data.sql) — Optional sample `INSERT` statements for 10 catalog products (no users, admin accounts, passwords, JWTs, or orders).

> [!NOTE]
> During generation of this documentation, MySQL Server 9.5 was detected listening on `localhost:3306`, but `DB_PASSWORD` was not configured in the environment (`ERROR 1045: Access denied`). Because live `SHOW CREATE TABLE` inspection could not be performed, [`schema.sql`](./schema.sql) was derived from the Spring Boot JPA entities, repositories, and Hibernate `MySQLDialect` mappings. Once connected to MySQL, you can verify live definitions with `SHOW CREATE TABLE <table_name>;`.

---

## MySQL Connection Configuration

From [`backend/src/main/resources/application.properties`](../backend/src/main/resources/application.properties):

| Property | Value / Placeholder | Notes |
|---|---|---|
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/shopsphere` | Database name is `shopsphere` |
| `spring.datasource.username` | `${DB_USERNAME:root}` | Defaults to `root` if `DB_USERNAME` is unset |
| `spring.datasource.password` | `${DB_PASSWORD}` | Required; no default in config |
| `spring.jpa.hibernate.ddl-auto` | `update` | Hibernate manages table creation and updates |
| `spring.jpa.properties.hibernate.dialect` | `org.hibernate.dialect.MySQLDialect` | MySQL dialect used by Hibernate ORM |

---

## Initial MySQL Setup

1. Ensure MySQL Server (MySQL 8.x / 9.x) is running on `localhost:3306`.
2. Create the empty `shopsphere` database (using MySQL CLI or MySQL Workbench):

   ```sql
   CREATE DATABASE IF NOT EXISTS shopsphere
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

   *(Optionally run [`schema.sql`](./schema.sql) if you want to pre-create all tables, constraints, and indexes before starting the backend.)*

---

## How Hibernate Manages the Schema

- The backend sets `spring.jpa.hibernate.ddl-auto=update`.
- When Spring Boot starts against an empty `shopsphere` database, Hibernate automatically creates and updates the 5 application tables from the JPA entities in `com.example.demo.entity`:
  - `products` (`Product`)
  - `users` (`User`)
  - `cart_items` (`CartItem`)
  - `orders` (`Order`)
  - `order_items` (`OrderItem`)
- Automated backend tests use the `test` profile ([`application-test.properties`](../backend/src/test/resources/application-test.properties)) backed by in-memory H2 (`MODE=MySQL`) with `ddl-auto=create-drop`, leaving your MySQL `shopsphere` database untouched.
- **Note on `products` column lengths**: `Product.description` and `Product.imageUrl` currently use Hibernate's default `VARCHAR(255)` length. Keep sample or admin-entered descriptions and image URLs within 255 characters unless the entity column length is expanded later.

### Entity Relationships

```mermaid
erDiagram
    users ||--o{ cart_items : "has"
    products ||--o{ cart_items : "referenced by"
    users ||--o{ orders : "places"
    orders ||--|{ order_items : "contains"
    products ||--o{ order_items : "optional snapshot link"
```

- Deleting a product from the Admin Dashboard is handled transactionally by `ProductService.deleteProduct()`: it removes referencing `cart_items` rows and sets `order_items.product_id = NULL`, keeping historical order snapshots (`product_name`, `category`, `image_url`, `unit_price`, `quantity`, `line_total`) intact.

---

## Required Environment Variables (Placeholders)

Set these environment variables in your shell or IDE run configuration before starting the Spring Boot backend (`backend`):

```powershell
# Database credentials
$env:DB_USERNAME = "<your-mysql-username>"          # Optional; defaults to root
$env:DB_PASSWORD = "<your-mysql-password>"          # Required

# JWT signing secret (Base64-encoded, at least 32 decoded bytes / 256 bits)
$env:JWT_SECRET = "<base64-encoded-32-byte-secret>" # Required

# Optional Admin account bootstrap (both must be set together to create initial ADMIN)
$env:ADMIN_EMAIL = "<your-admin-email>"
$env:ADMIN_PASSWORD = "<strong-password-8-to-72-chars>"
$env:ADMIN_NAME = "ShopSphere Admin"
```

Generate a compliant 32-byte Base64 `JWT_SECRET` in PowerShell:

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

For production HTTPS deployments, also configure:
- `APP_ALLOWED_ORIGINS` (comma-separated frontend origins)
- `JWT_COOKIE_SECURE=true`

---

## Importing Optional Sample Product Data

Spring Boot does **not** run [`sample-data.sql`](./sample-data.sql) automatically. You can either add products manually through the `/admin` dashboard, or import the optional sample catalog once into an empty `products` table:

**Using MySQL CLI (PowerShell):**

```powershell
Get-Content database/sample-data.sql | mysql -u <your-mysql-username> -p shopsphere
```

**Using MySQL Workbench:**

1. Connect to your local MySQL server.
2. Open [`database/sample-data.sql`](./sample-data.sql).
3. Execute the script against the `shopsphere` schema.
