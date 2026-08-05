import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { input, btnPrimary } from '../styles/ui';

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
    const styles = type === "error"
        ? "rounded-md bg-red-50 text-red-700 text-sm px-3 py-2"
        : "rounded-md bg-green-50 text-green-700 text-sm px-3 py-2";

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
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="bg-white shadow rounded-lg p-8 w-full max-w-md">
                <h2 className="text-2xl font-semibold text-gray-900">Welcome <br /> Sign in to your account</h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">Only use your @purdue.edu email address</p>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    {error && (
                        <Alert type="error">
                            {error}
                            {needsVerification && (
                                <div className="mt-2">
                                    <button
                                        type="button"
                                        onClick={handleResendVerification}
                                        className="text-red-700 underline text-sm font-medium"
                                    >
                                        Resend verification email
                                    </button>
                                </div>
                            )}
                        </Alert>
                    )}

                    {message && <Alert type="success">{message}</Alert>}

                    <div className="flex flex-col gap-3">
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
                                className={input}
                            />
                        </div>

                        <div className="relative">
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
                                className={`${input} pr-10`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                            >
                                <svg width="18" height="18" aria-hidden="true">
                                    <use href={`/icons.svg#${showPassword ? "eye-off-icon" : "eye-icon"}`} />
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                        <label htmlFor="rememberMe" className="flex items-center gap-2 text-gray-700">
                            <input
                                id="rememberMe"
                                name="rememberMe"
                                type="checkbox"
                                checked={formData.rememberMe}
                                onChange={handleChange}
                            />
                            Remember me
                        </label>
                        <Link to="/register" className="text-indigo-600 hover:text-indigo-700">Create an account</Link>
                    </div>

                    <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default LoginStandalone;