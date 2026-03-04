# Authentication Flow Quick Reference

## 🔄 Complete Authentication Flow

### 1. User Registration Flow

```
Client Request → POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com", 
  "password": "password123"
}

Backend Processing:
1. Validate input (express-validator)
2. Check if email exists
3. Hash password (bcrypt, salt rounds: 10)
4. Create user in database
5. Generate access token (15min) & refresh token (7d)
6. Store refresh token in database
7. Return user data + tokens

Response:
{
  "status": "success",
  "message": "User registered successfully",
  "data": {
    "user": {...},
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

### 2. User Login Flow

```
Client Request → POST /api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}

Backend Processing:
1. Validate input
2. Find user by email
3. Compare password with hashed password
4. Check if user is active
5. Generate new tokens
6. Update refresh token in database
7. Update lastLogin timestamp
8. Return user data + tokens

Response: Same as registration
```

### 3. Accessing Protected Routes

```
Client Request → GET /api/auth/me
Headers: {
  "Authorization": "Bearer <accessToken>"
}

Backend Processing (protect middleware):
1. Extract token from Authorization header
2. Verify token with JWT_SECRET
3. Decode token to get userId
4. Find user by userId
5. Check if user exists and is active
6. Attach user to req.user
7. Continue to route handler

Response:
{
  "status": "success",
  "message": "Profile fetched successfully",
  "data": {
    "user": {...}
  }
}
```

### 4. Token Refresh Flow (When Access Token Expires)

```
Client Request → POST /api/auth/refresh-token
{
  "refreshToken": "eyJhbGc..."
}

Backend Processing:
1. Verify refresh token with JWT_REFRESH_SECRET
2. Decode to get userId
3. Find user in database
4. Compare refresh token with stored token
5. Check if user is active
6. Generate NEW access token (15min)
7. Return new access token

Response:
{
  "status": "success",
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGc..."  // New token
  }
}

Note: Refresh token stays the same, only access token is regenerated
```

### 5. Logout Flow

```
Client Request → POST /api/auth/logout
Headers: {
  "Authorization": "Bearer <accessToken>"
}

Backend Processing:
1. Verify access token (protect middleware)
2. Clear refresh token from database (set to null)
3. Return success message

Response:
{
  "status": "success",
  "message": "Logout successful"
}

Client Action: Delete both tokens from storage
```

## 🔑 Token Lifetimes

- **Access Token**: 15 minutes (short-lived, used for API requests)
- **Refresh Token**: 7 days (long-lived, stored in database)

## 📦 Token Storage

### Backend:
- Access Token: NOT stored (stateless)
- Refresh Token: Stored in User model's `refreshToken` field

### Frontend (Client):
- Store both tokens in localStorage/cookies
- Send access token with every API request
- Use refresh token only when access token expires

## 🛡️ Security Features

1. **Password Hashing**: bcrypt with 10 salt rounds
2. **Token Expiration**: Short-lived access tokens
3. **Token Validation**: Every request verifies the token
4. **Database Check**: Refresh tokens validated against database
5. **User Status Check**: isActive flag checked on every auth
6. **Logout Invalidation**: Refresh token cleared on logout

## 🔄 Client-Side Implementation Pattern

```javascript
// Store tokens after login/register
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);

// Make API request with access token
const response = await fetch('/api/auth/me', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
  }
});

// If 401 error (token expired)
if (response.status === 401) {
  // Try to refresh token
  const refreshResponse = await fetch('/api/auth/refresh-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      refreshToken: localStorage.getItem('refreshToken')
    })
  });
  
  if (refreshResponse.ok) {
    const data = await refreshResponse.json();
    // Update access token
    localStorage.setItem('accessToken', data.data.accessToken);
    // Retry original request
  } else {
    // Refresh token also expired, redirect to login
    window.location.href = '/login';
  }
}

// Logout
await fetch('/api/auth/logout', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
  }
});
localStorage.removeItem('accessToken');
localStorage.removeItem('refreshToken');
```

## 🎯 HTTP Status Codes

- **200**: Success (login, refresh, get profile)
- **201**: Created (registration)
- **204**: No content (delete)
- **400**: Bad request (validation errors)
- **401**: Unauthorized (invalid/expired token)
- **403**: Forbidden (insufficient permissions)
- **404**: Not found (user not found)
- **500**: Internal server error

## 🚨 Common Error Messages

| Error | Reason | Solution |
|-------|--------|----------|
| "No token provided" | Missing Authorization header | Add Bearer token to headers |
| "Invalid token" | Token is malformed | Check token format |
| "Token has expired" | Access token expired | Use refresh token to get new one |
| "Invalid refresh token" | Refresh token invalid/expired | User must login again |
| "User not found" | User deleted after token issued | User must login again |
| "Invalid email or password" | Wrong credentials | Check email and password |
| "Email already exists" | Duplicate registration | Use different email |

## 🔐 Role-Based Access

### User Role (default):
- Can access own profile
- Can update own profile
- Can logout

### Admin Role:
- All user permissions +
- View all users
- View any user by ID
- Delete users

## 📝 JWT Token Structure

```javascript
// Access Token Payload
{
  "userId": "uuid-here",
  "iat": 1234567890,  // Issued at
  "exp": 1234568790   // Expires at (15 min later)
}

// Refresh Token Payload
{
  "userId": "uuid-here",
  "iat": 1234567890,  // Issued at
  "exp": 1235172690   // Expires at (7 days later)
}
```

## 🎨 Frontend Integration Checklist

- [ ] Store tokens in localStorage/cookies
- [ ] Add Authorization header to all protected requests
- [ ] Implement automatic token refresh
- [ ] Handle 401 errors (redirect to login)
- [ ] Clear tokens on logout
- [ ] Show loading states during auth
- [ ] Display error messages to user
- [ ] Redirect after successful login
- [ ] Protect routes that require authentication
- [ ] Show different UI for admin users

## 🧪 Testing Checklist

- [ ] Register new user
- [ ] Login with correct credentials
- [ ] Login with wrong credentials
- [ ] Access protected route with valid token
- [ ] Access protected route with expired token
- [ ] Refresh token successfully
- [ ] Refresh with invalid token
- [ ] Logout successfully
- [ ] Update profile
- [ ] Admin access all users
- [ ] User cannot access admin routes
