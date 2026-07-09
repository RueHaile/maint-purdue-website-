// Use alongside authMiddleware, which populates req.user.
export const requireRole = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
        return res.status(403).json({ error: "Not authorized for this action" });
    }
    next();
};
