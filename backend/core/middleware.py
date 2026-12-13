"""
Security headers middleware + global error handlers for Flask app.
"""
from flask import jsonify, request
from flask_jwt_extended import get_jwt, verify_jwt_in_request


SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=()",
}


def register_security_headers(app):
    @app.after_request
    def add_security_headers(response):
        for key, value in SECURITY_HEADERS.items():
            response.headers[key] = value
        return response


# POST endpoints that only read data, so the demo account may call them.
DEMO_ALLOWED_PATHS = {"/api/chat"}


def register_demo_guard(app):
    """Reject every write made with a demo token, whatever the route."""
    @app.before_request
    def block_demo_writes():
        if request.method in ("GET", "HEAD", "OPTIONS") or request.path in DEMO_ALLOWED_PATHS:
            return None
        try:
            verify_jwt_in_request(optional=True)
            is_demo = bool(get_jwt().get("demo"))
        except Exception:
            return None  # bad or expired token: let the route reject it
        if is_demo:
            return jsonify({"error": "Demo mode is read-only. Create an account to make changes."}), 403
        return None


def register_error_handlers(app):
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad request", "detail": str(e)}), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({"error": "Unauthorized"}), 401

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({"error": "Forbidden"}), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(422)
    def unprocessable(e):
        return jsonify({"error": "Unprocessable entity", "detail": str(e)}), 422

    @app.errorhandler(429)
    def rate_limited(e):
        return jsonify({"error": "Rate limit exceeded. Please try again later."}), 429

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"error": "Internal server error"}), 500
