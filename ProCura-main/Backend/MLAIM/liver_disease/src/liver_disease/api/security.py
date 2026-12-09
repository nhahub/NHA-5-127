"""API Key authentication and sliding-window rate limiting."""

from __future__ import annotations

import hmac
import logging
import math
import os
import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from fastapi import Depends, HTTPException, status
from fastapi.security import APIKeyHeader

logger = logging.getLogger(__name__)

API_KEY_HEADER_NAME = "X-API-Key"
API_KEY_ENV_VAR = "LIVER_API_KEY"
_WARNED_SHORT_KEY = False

api_key_header_scheme = APIKeyHeader(
    name=API_KEY_HEADER_NAME,
    auto_error=False,
    description="API key required for authenticated endpoints (send via `X-API-Key` header).",
)


class SlidingWindowRateLimiter:
    """Thread-safe in-memory per-client sliding-window rate limiter."""

    def __init__(self, max_requests: int = 120, window_seconds: int = 60) -> None:
        self.max_requests = int(max_requests)
        self.window_seconds = max(1, int(window_seconds))
        self._lock = threading.Lock()
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, client_key: str) -> Tuple[bool, int]:
        """Return (allowed, retry_after_seconds)."""
        if self.max_requests <= 0:
            return True, 0
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            q = self._hits[client_key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                retry_after = max(1, int(math.ceil(q[0] + self.window_seconds - now)))
                return False, retry_after
            q.append(now)
            return True, 0


def get_configured_api_key() -> str:
    """Read configured API key strictly from environment variables (never hardcoded)."""
    return os.getenv(API_KEY_ENV_VAR, "").strip()


async def verify_api_key(
    provided_key: str | None = Depends(api_key_header_scheme),
) -> str:
    """Validate `X-API-Key` header using constant-time comparison.

    Returns HTTP 401 when credentials are missing or invalid, and fails closed
    (HTTP 503) if the server has not configured `LIVER_API_KEY`.
    """
    global _WARNED_SHORT_KEY
    expected_key = get_configured_api_key()
    if not expected_key:
        logger.error("Server misconfiguration: environment variable %s is not set.", API_KEY_ENV_VAR)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="API authentication is not configured on the server.",
        )

    if len(expected_key) < 16 and not _WARNED_SHORT_KEY:
        logger.warning("%s is shorter than 16 characters; configure a strong random secret.", API_KEY_ENV_VAR)
        _WARNED_SHORT_KEY = True

    if not provided_key or not hmac.compare_digest(provided_key.strip(), expected_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key. Provide a valid key in the 'X-API-Key' header.",
            headers={"WWW-Authenticate": "ApiKey"},
        )

    return provided_key
