import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../components/Storefront";
import { loginUser, registerUser } from "../services/authApi";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordScore(password) {
  if (!password) return 0;
  return [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;
}

export default function AuthPage({ mode, user, onAuthenticated }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [remember, setRemember] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const score = passwordScore(form.password);
  const redirectTarget = searchParams.get("redirect");
  const destination =
    redirectTarget?.startsWith("/") && !redirectTarget.startsWith("//")
      ? redirectTarget
      : "/";

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
    setMessage("");
  }

  function validate() {
    const nextErrors = {};
    if (!emailPattern.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (isSignup) {
      if (form.name.trim().length < 2) nextErrors.name = "Enter your full name.";
      const phoneDigits = form.phone.replace(/\D/g, "");
      if (phoneDigits.length !== 10) {
        nextErrors.phone = "Enter a valid 10-digit mobile number.";
      }
      if (form.password.length < 8) {
        nextErrors.password = "Use at least 8 characters.";
      }
      if (form.confirmPassword !== form.password) {
        nextErrors.confirmPassword = "Passwords do not match.";
      }
      if (!acceptedTerms) nextErrors.terms = "Please accept the terms to continue.";
    } else if (!isForgot && !form.password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    if (isForgot) {
      setMessage("Password reset is not available yet. No email was sent.");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      const result = isSignup
        ? await registerUser({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            password: form.password,
            remember: true,
          })
        : await loginUser({
            email: form.email.trim(),
            password: form.password,
            remember,
          });

      if (result.error) {
        if (result.fieldErrors) {
          setErrors((current) => ({ ...current, ...result.fieldErrors }));
        }
        setMessage(result.error);
        return;
      }

      await onAuthenticated(result.user);
      navigate(destination, { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  if (user && !isForgot) {
    return (
      <div className="auth-page section-wrap">
        <section className="auth-page-card">
          <div className="auth-mark">S<span>.</span></div>
          <span className="eyebrow">ALREADY SIGNED IN</span>
          <h1>Welcome back, {user.name}.</h1>
          <p>You’re signed in with {user.email}.</p>
          <Link className="button button-dark auth-submit" to={destination}>
            Continue <Icon name="arrow" size={18} />
          </Link>
        </section>
      </div>
    );
  }

  const title = isSignup
    ? "Create your account"
    : isForgot
      ? "Reset your password"
      : "Welcome back";

  return (
    <div className="auth-page section-wrap">
      <section className="auth-page-card">
        <Link className="auth-back-link" to="/" aria-label="Back to ShopSphere home">
          ← ShopSphere
        </Link>
        <div className="auth-mark">S<span>.</span></div>
        <span className="eyebrow">
          {isSignup ? "A GOOD PLACE TO START" : isForgot ? "ACCOUNT HELP" : "GOOD TO SEE YOU"}
        </span>
        <h1>{title}</h1>
        <p className="auth-intro">
          {isSignup
            ? "Create an account to keep your good finds close."
            : isForgot
              ? "Enter your email to check password reset availability."
              : "Sign in to continue with your ShopSphere order."}
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <AuthField
              label="Full name"
              name="name"
              value={form.name}
              onChange={updateField}
              error={errors.name}
              placeholder="Your name"
              autoComplete="name"
            />
          )}
          <AuthField
            label="Email address"
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            error={errors.email}
            placeholder="you@example.com"
            autoComplete="email"
          />
          {isSignup && (
            <AuthField
              label="Phone number"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={updateField}
              error={errors.phone}
              placeholder="98765 43210"
              autoComplete="tel"
            />
          )}
          {!isForgot && (
            <AuthField
              label="Password"
              name="password"
              type={passwordVisible ? "text" : "password"}
              value={form.password}
              onChange={updateField}
              error={errors.password}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              trailing={(
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                >
                  {passwordVisible ? "Hide" : "Show"}
                </button>
              )}
            />
          )}
          {isSignup && (
            <>
              <div className="password-strength" aria-live="polite">
                <div className={`strength-meter strength-${score}`}>
                  {[1, 2, 3, 4].map((segment) => <span key={segment} />)}
                </div>
                <span>{form.password ? ["Weak", "Fair", "Good", "Strong"][Math.max(0, score - 1)] : "Password strength"}</span>
              </div>
              <AuthField
                label="Confirm password"
                name="confirmPassword"
                type={confirmationVisible ? "text" : "password"}
                value={form.confirmPassword}
                onChange={updateField}
                error={errors.confirmPassword}
                placeholder="Enter your password again"
                autoComplete="new-password"
                trailing={(
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setConfirmationVisible((visible) => !visible)}
                    aria-label={confirmationVisible ? "Hide confirmation password" : "Show confirmation password"}
                  >
                    {confirmationVisible ? "Hide" : "Show"}
                  </button>
                )}
              />
              <label className="auth-checkbox terms-checkbox">
                <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
                <span>I agree to the terms and conditions.</span>
              </label>
              {errors.terms && <small className="auth-field-error">{errors.terms}</small>}
            </>
          )}
          {!isSignup && !isForgot && (
            <div className="auth-form-options">
              <label className="auth-checkbox">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <span>Remember me</span>
              </label>
              <Link to={`/forgot-password${redirectTarget ? `?redirect=${encodeURIComponent(redirectTarget)}` : ""}`} className="auth-inline-link">Forgot password?</Link>
            </div>
          )}
          {message && <p className="auth-form-message" role="status">{message}</p>}
          <button className="button button-dark auth-submit" type="submit" disabled={submitting}>
            {submitting ? "Please wait…" : isSignup ? "Create account" : isForgot ? "Continue" : "Log in"}
            {!submitting && <Icon name="arrow" size={18} />}
          </button>
        </form>

        {!isForgot ? (
          <p className="auth-switch">
            {isSignup ? "Already have an account? " : "New to ShopSphere? "}
            <Link to={`${isSignup ? "/login" : "/signup"}${redirectTarget ? `?redirect=${encodeURIComponent(redirectTarget)}` : ""}`}>
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        ) : (
          <p className="auth-switch"><Link to={`/login${redirectTarget ? `?redirect=${encodeURIComponent(redirectTarget)}` : ""}`}>Back to log in</Link></p>
        )}
        <p className="auth-demo-note">Your password is encrypted with BCrypt on our server and sessions use HttpOnly cookies.</p>
      </section>
    </div>
  );
}

function AuthField({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
  trailing,
}) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <span className="auth-input-wrap">
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        {trailing}
      </span>
      {error && <small id={`${name}-error`} className="auth-field-error">{error}</small>}
    </label>
  );
}
