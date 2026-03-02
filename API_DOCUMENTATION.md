# API Response Examples & Documentation

## Response Format

All API responses follow this format:

```json
{
  "success": true/false,
  "message": "Operation message",
  "data": {}
}
```

## Error Responses

```json
{
  "success": false,
  "message": "Error description"
}
```

---

## Authentication

### Signup Response

**Request:**
```
POST /api/auth/signup
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "username": "johndoe",
  "password": "password123",
  "confirmPassword": "password123"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "User created successfully. Please verify your email.",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "username": "johndoe",
      "email": "john@example.com",
      "avatar": null,
      "bio": "",
      "isVerified": false,
      "stats": {
        "postsCount": 0,
        "followersCount": 0,
        "followingCount": 0
      },
      "createdAt": "2024-12-10T12:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### Login Response

**Request:**
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "username": "johndoe",
      "email": "john@example.com",
      "avatar": "https://s3.amazonaws.com/loupenet-media/avatars/avatar-1.jpg",
      "bio": "Software developer and photography enthusiast",
      "website": "https://johndoe.com",
      "location": "San Francisco, CA",
      "isVerified": true,
      "isPrivate": false,
      "stats": {
        "postsCount": 15,
        "followersCount": 250,
        "followingCount": 180
      },
      "createdAt": "2024-12-10T12:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error (401):**
```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

---

## Users

### Get Current User

**Request:**
```
GET /api/users/current
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "firstName": "John",
      "lastName": "Doe",
      "username": "johndoe",
      "email": "john@example.com",
      "avatar": "https://s3.amazonaws.com/...",
      "bio": "Developer | Photographer",
      "stats": {
        "postsCount": 15,
        "followersCount": 250,
        "followingCount": 180
      }
    }
  }
}
```

### Get User Profile

**Request:**
```
GET /api/users/username/johndoe
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "username": "johndoe",
      "firstName": "John",
      "lastName": "Doe",
      "avatar": "https://s3.amazonaws.com/...",
      "bio": "Developer | Photographer",
      "website": "https://johndoe.com",
      "isVerified": true,
      "isPrivate": false,
      "stats": {
        "postsCount": 15,
        "followersCount": 250,
        "followingCount": 180
      }
    },
    "isFollowing": true,
    "followersCount": 250,
    "followingCount": 180
  }
}
```

---

## Posts

### Create Post

**Request:**
```
POST /api/posts
Authorization: Bearer <accessToken>
Content-Type: multipart/form-data

Parameters:
- caption: "Beautiful sunset! #nature #photography"
- location: "San Francisco, CA"
- tags: "#nature #photography"
- media: [image1.jpg, image2.jpg]
```

**Response (201):**
```json
{
  "success": true,
  "message": "Post created successfully",
  "data": {
    "post": {
      "id": "607f1f77bcf86cd799439012",
      "author": {
        "id": "507f1f77bcf86cd799439011",
        "username": "johndoe",
        "avatar": "https://s3.amazonaws.com/..."
      },
      "caption": "Beautiful sunset! #nature #photography",
      "media": [
        {
          "url": "https://s3.amazonaws.com/loupenet-media/posts/images/...",
          "type": "image",
          "thumbnail": "https://s3.amazonaws.com/loupenet-media/posts/thumbnails/..."
        }
      ],
      "location": {
        "name": "San Francisco, CA"
      },
      "tags": {
        "hashtags": ["#nature", "#photography"]
      },
      "stats": {
        "likesCount": 0,
        "commentsCount": 0,
        "savesCount": 0,
        "viewsCount": 0
      },
      "createdAt": "2024-12-10T12:00:00.000Z"
    }
  }
}
```

### Get Post

**Request:**
```
GET /api/posts/607f1f77bcf86cd799439012
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "post": {
      "id": "607f1f77bcf86cd799439012",
      "author": {
        "id": "507f1f77bcf86cd799439011",
        "username": "johndoe",
        "firstName": "John",
        "lastName": "Doe",
        "avatar": "https://s3.amazonaws.com/..."
      },
      "caption": "Beautiful sunset! #nature #photography",
      "media": [...],
      "stats": {
        "likesCount": 42,
        "commentsCount": 8,
        "savesCount": 15,
        "viewsCount": 320
      },
      "likes": [
        {
          "userId": {
            "id": "507f1f77bcf86cd799439012",
            "username": "jane_doe"
          },
          "createdAt": "2024-12-10T13:00:00.000Z"
        }
      ],
      "createdAt": "2024-12-10T12:00:00.000Z"
    }
  }
}
```

### Like Post

**Request:**
```
POST /api/posts/607f1f77bcf86cd799439012/like
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Post liked successfully"
}
```

**Error (400):**
```json
{
  "success": false,
  "message": "You have already liked this post"
}
```

---

## Feed

### Get Following Feed

**Request:**
```
GET /api/feed/following?page=1&limit=20
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "607f1f77bcf86cd799439012",
        "author": {
          "id": "507f1f77bcf86cd799439011",
          "username": "johndoe",
          "avatar": "https://s3.amazonaws.com/..."
        },
        "caption": "Amazing day at the beach!",
        "media": [...],
        "stats": {
          "likesCount": 125,
          "commentsCount": 23,
          "savesCount": 45
        },
        "createdAt": "2024-12-10T12:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

---

## Notifications

### Get Notifications

**Request:**
```
GET /api/notifications?page=1&limit=20
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "607f1f77bcf86cd799439012",
        "type": "like",
        "actor": {
          "id": "507f1f77bcf86cd799439012",
          "username": "jane_doe",
          "avatar": "https://s3.amazonaws.com/..."
        },
        "message": "jane_doe liked your post",
        "relatedModel": "Post",
        "relatedId": "607f1f77bcf86cd799439013",
        "isRead": false,
        "createdAt": "2024-12-10T14:00:00.000Z"
      },
      {
        "id": "607f1f77bcf86cd799439013",
        "type": "follow",
        "actor": {
          "id": "507f1f77bcf86cd799439013",
          "username": "bob_smith",
          "avatar": "https://s3.amazonaws.com/..."
        },
        "message": "bob_smith started following you",
        "isRead": false,
        "createdAt": "2024-12-10T13:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42
    }
  }
}
```

---

## Common Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Please provide all required fields"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Invalid or expired access token"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Not authorized to perform this action"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Resource not found"
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "Email or username already exists"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "message": "Too many requests from this IP, please try again later."
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal Server Error"
}
```

---

## Pagination

### Offset-Based (Lists)
```
GET /api/posts?page=2&limit=10
```

```json
{
  "pagination": {
    "page": 2,
    "limit": 10,
    "total": 150,
    "totalPages": 15,
    "hasNext": true,
    "hasPrev": true
  }
}
```

### Cursor-Based (Feeds)
```
GET /api/feed/explore?cursor=607f1f77bcf86cd799439012&limit=20
```

```json
{
  "items": [...],
  "hasMore": true,
  "nextCursor": "607f1f77bcf86cd799439010"
}
```

---

## Rate Limiting Headers

All responses include rate limit headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1639149659
Retry-After: 60 (on 429 response)
```

---

## File Upload Limits

- **Images**: Max 5MB, formats: JPEG, PNG, GIF, WebP
- **Videos**: Max 100MB, formats: MP4, MOV, MPEG
- **Avatars**: Max 5MB, formats: JPEG, PNG, GIF, WebP

---

## Date Format

All dates are in ISO 8601 format (UTC):
```
2024-12-10T12:00:00.000Z
```

---

## Sorting

Supported sort parameters (varies by endpoint):
```
?sort=createdAt:desc
?sort=likesCount:desc
?sort=followersCount:asc
```

---

## Filtering

Example:
```
GET /api/posts?author=507f1f77bcf86cd799439011&visibility=public
GET /api/notifications?type=like&isRead=false
```

---

## Next Steps

1. **Test API**: Import Postman collection
2. **Setup Frontend**: Create API client
3. **Deploy**: Use deployment guide
4. **Monitor**: Setup error tracking and logging
5. **Scale**: Optimize and scale as needed
