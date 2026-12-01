# API Endpoints & Schemas Reference

Base API prefix: `/api/v1`

Authentication uses a Bearer JWT token in the `Authorization` header:
```http
Authorization: Bearer <token>
```

---

## Shared Enums & Reusable Schemas

### Enums
```ts
export type UserRole = "admin" | "manager" | "staff";
export type MovementType = "IN" | "OUT" | "ADJUSTMENT";
```

### Reusable Response Schemas
```ts
export interface UserCreated {
  id: string; // UUID
  name: string;
  email: string; // EmailStr
  role: UserRole;
  created_at: string; // ISO 8601 datetime
}

export interface TokenData {
  id: string; // UUID
  role: UserRole;
}

export interface Userdata {
  name: string;
  role: UserRole;
}

export interface Category {
  id: string; // UUID
  name: string;
  category_description: string;
  created_at: string; // ISO 8601 datetime
}

export interface CategoryResponse {
  id: string; // UUID
  name: string;
}

export interface Product {
  id: string; // UUID
  name: string;
  sku: string;
  price: string; // Decimal (serialized as string in JSON)
  quantity: number; // int
  min_stock_level: number; // int
  is_active: boolean;
  category: CategoryResponse;
  created_at: string; // ISO 8601 datetime
  updated_at: string; // ISO 8601 datetime
}

export interface ProductSummary {
  total_products: number; // int
  total_quantity: number; // int
  low_stock: number; // int
  out_of_stock: number; // int
}

export interface StockMovement {
  id: string; // UUID
  product_id: string; // UUID
  movement_type: MovementType;
  quantity: number; // int
  previous_quantity: number; // int
  new_quantity: number; // int
  reason: string | null;
  created_at: string; // ISO 8601 datetime
  user: Userdata;
}
```

---

## 1. Users (`/api/v1/users`)

### `POST /api/v1/users/register`
- **Auth / Role:** `ADMIN_ONLY` (`admin`)
- **Request Body (`User`):**
  ```ts
  {
    name: string;
    password: string;
    email: string; // EmailStr
    role?: UserRole; // defaults to "staff"
  }
  ```
- **Response (`UserCreated`):**
  ```ts
  {
    id: string; // UUID
    name: string;
    email: string;
    role: UserRole;
    created_at: string; // ISO 8601 datetime
  }
  ```

### `GET /api/v1/users/`
- **Auth / Role:** `ADMIN_ONLY` (`admin`)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`UserCreated[]`):**
  ```ts
  UserCreated[]
  ```

### `POST /api/v1/users/login`
- **Auth / Role:** Public (no token required)
- **Request Body (`login`):**
  ```ts
  {
    email: string; // EmailStr
    password: string;
  }
  ```
- **Response:**
  ```ts
  {
    token: string;
    token_type: "bearer";
  }
  ```

### `POST /api/v1/users/test`
- **Auth / Role:** Authenticated (`get_current_user` — any valid token)
- **Request Body:** None
- **Response:**
  ```ts
  {
    message: "user is authenticated";
    "user details": TokenData; // { id: string, role: UserRole }
  }
  ```

---

## 2. Categories (`/api/v1/categories`)

### `GET /api/v1/categories/`
- **Auth / Role:** Authenticated (`get_current_user` — any valid token)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`Category[]`):**
  ```ts
  Category[]
  ```

### `POST /api/v1/categories/`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Request Body (`CreateCategory`):**
  ```ts
  {
    name: string;
    category_description: string;
  }
  ```
- **Response (`Category`):**
  ```ts
  {
    id: string; // UUID
    name: string;
    category_description: string;
    created_at: string; // ISO 8601 datetime
  }
  ```

---

## 3. Products (`/api/v1/product`)

### `POST /api/v1/product/`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Request Body (`CreateProduct`):**
  ```ts
  {
    name: string;
    category_id: string; // UUID
    price: number | string; // Decimal
    quantity?: number; // int, default: 0
    min_stock_level?: number; // int, default: 3
  }
  ```
- **Response (`Product`):**
  ```ts
  Product
  ```

### `GET /api/v1/product/`
- **Auth / Role:** Public (no auth dependency on route)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`Product[]`):**
  ```ts
  Product[]
  ```

### `GET /api/v1/product/search`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Query Parameters:**
  - `q?: string | null` (matches product `name` or `sku`, case-insensitive)
  - `category_id?: string | null` (UUID)
  - `min_price?: number | null` (float)
  - `max_price?: number | null` (float)
  - `in_stock?: boolean | null`
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`Product[]`):**
  ```ts
  Product[]
  ```

### `GET /api/v1/product/summary`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Query Parameters:** None
- **Response (`productSummary`):**
  ```ts
  {
    total_products: number; // int
    total_quantity: number; // int
    low_stock: number; // int
    out_of_stock: number; // int
  }
  ```

### `GET /api/v1/product/low-stock`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`Product[]`):**
  ```ts
  Product[]
  ```

### `GET /api/v1/product/out-of-stock`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`Product[]`):**
  ```ts
  Product[]
  ```

### `GET /api/v1/product/stock-eval`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Query Parameters:** None
- **Response:**
  ```ts
  {
    "total evaluation": number | string; // sum(price * quantity), defaults to 0
  }
  ```

### `GET /api/v1/product/{id}`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Path Parameters:**
  - `id: string` (UUID)
- **Response (`Product`):**
  ```ts
  Product
  ```

### `PUT /api/v1/product/{id}`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Path Parameters:**
  - `id: string` (UUID)
- **Request Body (`UpdateProduct`):**
  ```ts
  {
    name?: string | null;
    price?: number | string | null; // Decimal
    quantity?: number | null; // int
    category_id?: string | null; // UUID
  }
  ```
- **Response (`Product`):**
  ```ts
  Product
  ```

### `PATCH /api/v1/product/{id}/archive`
- **Auth / Role:** `ADMIN_ONLY` (`admin`)
- **Path Parameters:**
  - `id: string` (UUID)
- **Request Body:** None
- **Response (`Product`):**
  ```ts
  Product
  ```

---

## 4. Inventory / Stock Movements (`/api/v1/inventory`)

### `POST /api/v1/inventory/stock-in`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Request Body (`CreateStockMovement`):**
  ```ts
  {
    product_id: string; // UUID
    movement_type: MovementType; // "IN"
    quantity: number; // int
    reason?: string | null;
  }
  ```
- **Response (`StockMovement`):**
  ```ts
  StockMovement
  ```

### `POST /api/v1/inventory/stock-out`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Request Body (`CreateStockMovement`):**
  ```ts
  {
    product_id: string; // UUID
    movement_type: MovementType; // "OUT"
    quantity: number; // int
    reason?: string | null;
  }
  ```
- **Response (`StockMovement`):**
  ```ts
  StockMovement
  ```

### `POST /api/v1/inventory/stock-adjustment`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Request Body (`CreateStockMovement`):**
  ```ts
  {
    product_id: string; // UUID
    movement_type: MovementType; // "ADJUSTMENT"
    quantity: number; // int (sets new stock quantity to this value)
    reason?: string | null;
  }
  ```
- **Response (`StockMovement`):**
  ```ts
  StockMovement
  ```

### `GET /api/v1/inventory/{product_id}/history`
- **Auth / Role:** `STAFF_ACCESS` (`staff`, `manager`, `admin`)
- **Path Parameters:**
  - `product_id: string` (UUID)
- **Query Parameters:**
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`StockMovement[]`):**
  ```ts
  StockMovement[]
  ```

### `GET /api/v1/inventory/stock-movement`
- **Auth / Role:** `MANAGERS_ONLY` (`manager`, `admin`)
- **Query Parameters:**
  - `movement_type: MovementType` (**required** — `"IN" | "OUT" | "ADJUSTMENT"`)
  - `skip?: number` (int, default: `0`)
  - `limit?: number` (int, default: `10`)
- **Response (`StockMovement[]`):**
  ```ts
  StockMovement[]
  ```
