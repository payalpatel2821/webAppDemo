# Agent Memory - FastAPI Backend Engineer

## Project Structure
- Backend root: `backend/`
- App package: `backend/app/`
- Services: `backend/app/services/`
- Models: `backend/app/models/`
- Config: `backend/app/config.py` (uses pydantic-settings)
- Entry point: `backend/app/main.py`

## Key Decisions
- **Password hashing**: Uses `bcrypt` directly (NOT passlib). passlib 1.7.4 is incompatible with bcrypt>=4.x due to `detect_wrap_bug()` crash. Fixed 2026-03-01.
- **JWT**: python-jose with `settings.SECRET_KEY` and `settings.ALGORITHM`
- **DB**: Synchronous SQLAlchemy with psycopg2-binary (PostgreSQL)
- **Auth functions** in `app/services/auth_service.py`: `hash_password`, `verify_password`, `create_access_token`, `decode_access_token`

## Known Issues (Resolved)
- passlib[bcrypt] + bcrypt>=4.x causes `ValueError: password cannot be longer than 72 bytes` on every verify call. Fix: use `bcrypt` directly instead of passlib CryptContext.
