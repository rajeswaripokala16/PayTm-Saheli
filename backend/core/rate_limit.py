from collections import defaultdict, deque
import time
from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from core.config import get_settings


class SimpleRateLimitMiddleware(BaseHTTPMiddleware):
    """In-memory per-IP sliding-window rate limiter for hackathon API protection."""

    def __init__(self, app, max_per_minute: int | None = None):
        super().__init__(app)
        self.max_per_minute = max_per_minute or get_settings().RATE_LIMIT_PER_MINUTE
        self.buckets: dict[str, deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next):
        if request.url.path in ("/health", "/docs", "/openapi.json", "/redoc"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        window_start = now - 60.0
        bucket = self.buckets[client_ip]

        while bucket and bucket[0] < window_start:
            bucket.popleft()

        if len(bucket) >= self.max_per_minute:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "detail": "Too many requests. Please wait a moment and try again."
                },
            )

        bucket.append(now)
        return await call_next(request)
