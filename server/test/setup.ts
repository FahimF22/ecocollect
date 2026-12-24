/**
 * Runs before every test file, before the app's modules load: a fixed, offline
 * configuration so tests never read the developer's .env or touch real services.
 */
process.env.DOTENV_CONFIG_PATH = 'test/.env.none';
process.env.DOTENV_CONFIG_QUIET = 'true';
process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.AUTH_URL = 'http://localhost:3000';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/ecocollect-test';
process.env.STRIPE_SECRET_KEY = 'sk_test_offline';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_offline_test_secret';
delete process.env.GEMINI_API_KEY;
