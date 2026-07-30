import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import "./Auth.css";

type MessageResponse = {
    data: {
        message: string;
    };
};

type LoginError = {
    response?: {
        data?: {
            message?: string;
            error?: string;
        };
    };
};

type AlertProps = {
    type: "error" | "success";
    children: ReactNode;
};

type FormData = {
    email: string;
    password: string;
    rememberMe: boolean;
};

function fakeResendVerification(email: string): Promise<MessageResponse> {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({ data: { message: `Verification email resent to ${email}` } });
        }, 400);
    });
}

function Alert({ type, children }: AlertProps) {
    const styles = type === "error" ? "auth-alert auth-alert-error" : "auth-alert auth-alert-success";

    return <div className={styles}>{children}</div>;
}

function LoginStandalone() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState<FormData>({
        email: "",
        password: "",
        rememberMe: false,
    });

    const [error, setError] = useState<string>("");
    const [message, setMessage] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [needsVerification, setNeedsVerification] = useState<boolean>(false);
    const [showPassword, setShowPassword] = useState<boolean>(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");
        setMessage("");
        setNeedsVerification(false);
        setLoading(true);

        if (!formData.email.endsWith("@purdue.edu")) {
            setError("Only use your @purdue.edu email address");
            setLoading(false);
            return;
        }

        try {
            await login(formData.email, formData.password);
            const redirectTo =
                (location.state as { from?: Location })?.from?.pathname || "/";
            navigate(redirectTo, { replace: true });
        } catch (error: unknown) {
            const loginError = error as LoginError;
            const errorMessage =
                loginError.response?.data?.message ||
                loginError.response?.data?.error ||
                "Login failed";

            setError(errorMessage);

            if (errorMessage.includes("verify your email")) {
                setNeedsVerification(true);
            }
        } finally {
            console.log(formData);
            setLoading(false);
        }
    };

    const handleResendVerification = async () => {
        if (!formData.email) {
            setError("Only use your @purdue.edu email address");
            return;
        }

        const response = await fakeResendVerification(formData.email);
        setMessage(response.data.message);
        setNeedsVerification(false);
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, type, checked, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h2 className="auth-title">Welcome <br /> Sign in to your account</h2>
                <p className="auth-subtitle">Only use your @purdue.edu email address</p>

                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && (
                        <Alert type="error">
                            {error}
                            {needsVerification && (
                                <div>
                                    <button
                                        type="button"
                                        onClick={handleResendVerification}
                                        className="auth-resend-button"
                                    >
                                        Resend verification email
                                    </button>
                                </div>
                            )}
                        </Alert>
                    )}

                    {message && <Alert type="success">{message}</Alert>}

                    <div className="auth-fields">
                        <div>
                            <label htmlFor="email" className="sr-only">
                                Email address
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@purdue.edu"
                                className="auth-input"
                            />
                        </div>

                        <div className="auth-password-field">
                            <label htmlFor="password" className="sr-only">
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                required
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Password"
                                className="auth-input"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="auth-password-toggle"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                            >
                                <svg width="18" height="18" aria-hidden="true">
                                    <use href={`/icons.svg#${showPassword ? "eye-off-icon" : "eye-icon"}`} />
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div className="auth-row">
                        <label htmlFor="rememberMe" className="auth-checkbox-label">
                            <input
                                id="rememberMe"
                                name="rememberMe"
                                type="checkbox"
                                checked={formData.rememberMe}
                                onChange={handleChange}
                            />
                            Remember me
                        </label>
                        <Link to="/register" className="auth-link">Create an account</Link>
                    </div>

                    <div>
                        <button type="submit" disabled={loading} className="auth-button">
                            {loading ? "Signing in..." : "Sign in"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default LoginStandalone;