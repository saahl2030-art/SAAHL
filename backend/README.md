# Sahil Backend - Authentication System

## Overview

This is the Django backend for the Sahil recruitment platform, implementing a complete authentication system with role-based access control.

## Setup Complete ✅

### Installed Packages

- Django 5.2.9
- Django REST Framework
- django-cors-headers
- python-dotenv
- Pillow (for image handling)
- Stripe (for payments)
- psycopg2-binary (PostgreSQL support)
- cloudinary (Cloudinary integration)
- dj-database-url (Database URL parsing)
- whitenoise (Static file serving)
- django-cloudinary-storage (Cloudinary storage backend)
- gunicorn (WSGI server for production)

### Apps Created

1. **users** - Authentication and user management
2. **maids** - Maid profiles (to be implemented)
3. **bookings** - Booking system (to be implemented)

## Database Models

### User Model

Extended from Django's AbstractUser with:

- `role`: ADMIN, OFFICE, or SPONSOR
- Custom authentication with email/username

### OfficeProfile

- `license_doc`: File upload for license
- `subscription_plan`: Subscription tier
- `policy_text`: Office policies

### SponsorProfile

- `emirate`: Sponsor's emirate
- `address`: Full address
- `iban`: Bank account (optional)

## API Endpoints

### Authentication Endpoints

#### 1. Register

**POST** `/api/auth/register/`

**Request Body (Sponsor):**

```json
{
  "username": "sponsor_username",
  "email": "sponsor@example.com",
  "password": "securepassword",
  "password2": "securepassword",
  "first_name": "Ahmed",
  "last_name": "Ali",
  "role": "SPONSOR",
  "emirate": "دبي",
  "address": "Test Address",
  "iban": "AE123456789"
}
```

**Request Body (Office):**

```json
{
  "username": "office_username",
  "email": "office@example.com",
  "password": "securepassword",
  "password2": "securepassword",
  "first_name": "Office",
  "last_name": "Name",
  "role": "OFFICE",
  "subscription_plan": "BASIC",
  "policy_text": "Our policies..."
}
```

**Response:**

```json
{
  "user": {
    "id": 1,
    "username": "sponsor_username",
    "email": "sponsor@example.com",
    "first_name": "Ahmed",
    "last_name": "Ali",
    "role": "SPONSOR",
    "sponsor_profile": {
      "emirate": "دبي",
      "address": "Test Address",
      "iban": "AE123456789"
    }
  },
  "token": "9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b",
  "message": "User registered successfully"
}
```

#### 2. Login

**POST** `/api/auth/login/`

**Request Body:**

```json
{
  "username": "sponsor_username",
  "password": "securepassword"
}
```

**Response:**

```json
{
  "user": {
    "id": 1,
    "username": "sponsor_username",
    "email": "sponsor@example.com",
    "role": "SPONSOR",
    "sponsor_profile": {...}
  },
  "token": "9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b",
  "message": "Login successful"
}
```

#### 3. Logout

**POST** `/api/auth/logout/`

**Headers:**

```
Authorization: Token 9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b
```

**Response:**

```json
{
  "message": "Logout successful"
}
```

#### 4. Get/Update Profile

**GET/PATCH** `/api/auth/profile/`

**Headers:**

```
Authorization: Token 9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b
```

**Response:**

```json
{
  "id": 1,
  "username": "sponsor_username",
  "email": "sponsor@example.com",
  "first_name": "Ahmed",
  "last_name": "Ali",
  "role": "SPONSOR",
  "sponsor_profile": {
    "emirate": "دبي",
    "address": "Test Address",
    "iban": "AE123456789"
  }
}
```

## Running the Server

1. **Activate Virtual Environment:**

```powershell
.\venv\Scripts\activate
```

2. **Run Migrations (Already Done):**

```powershell
python manage.py migrate
```

3. **Create Superuser (Optional):**

```powershell
python manage.py createsuperuser
```

4. **Start Development Server:**

```powershell
python manage.py runserver
```

Server will be available at: `http://localhost:8000`

## Testing the API

Run the test script:

```powershell
python test_api.py
```

Or use the admin panel:

- URL: `http://localhost:8000/admin/`
- Create a superuser first if you haven't

## Frontend Integration

The frontend (Next.js) should:

1. **Store the token** received from login/register in localStorage or cookies
2. **Include the token** in all authenticated requests:

   ```javascript
   headers: {
     'Authorization': `Token ${token}`,
     'Content-Type': 'application/json'
   }
   ```

3. **Handle responses** appropriately based on status codes:
   - 200/201: Success
   - 400: Validation errors
   - 401: Unauthorized (redirect to login)
   - 403: Forbidden

## Deployment to Render.com

1. **Prepare Environment Variables:**
   - Copy `.env.example` to `.env.production` and fill in your production values
   - Set the following environment variables in Render dashboard:
     - `SECRET_KEY`: A secure secret key
     - `DEBUG`: False
     - `ALLOWED_HOSTS`: Your Render domain (e.g., your-app-name.onrender.com)
     - `RENDER_EXTERNAL_HOSTNAME`: Your Render domain
     - `DATABASE_URL`: Your PostgreSQL connection URL
     - `CLOUDINARY_URL`: Your Cloudinary URL
     - `CORS_ALLOWED_ORIGINS`: Your frontend URL (https://sahil-lake.vercel.app)

2. **Configure Render:**
   - Connect your GitHub repository to Render
   - Set the build command: `pip install -r backend/requirements.txt`
   - Set the start command: `python backend/manage.py migrate && gunicorn sahil.wsgi:application`
   - Add environment variables as mentioned above

3. **Deploy:**
   - Push to your repository to trigger automatic deployment
   - Monitor logs in Render dashboard for any issues

## Production Considerations

1. **Security:**
   - Always use strong secret keys in production
   - Set DEBUG=False to prevent sensitive information leakage
   - Configure proper ALLOWED_HOSTS to prevent HTTP Host header attacks
   - Use HTTPS in production

2. **Media Files:**
   - Cloudinary is configured for media file storage in production
   - Local file storage is used in development

3. **Static Files:**
   - Whitenoise is configured to serve static files in production
   - Run `python manage.py collectstatic` during deployment

4. **Database:**
   - SQLite is used for development
   - PostgreSQL is recommended for production (configured via DATABASE_URL)

## Next Steps

1. ✅ Backend environment setup
2. ✅ User authentication system
3. ⏳ Implement Maid models and API
4. ⏳ Implement Booking system
5. ⏳ Integrate with frontend
6. ⏳ Add payment gateway
7. ⏳ Implement AI matching logic

## Notes

- CORS is configured to allow your frontend domain in production
- Using SQLite for development (switch to PostgreSQL for production)
- Token authentication is stateless and suitable for mobile apps
- All passwords are hashed using Django's default PBKDF2 algorithm