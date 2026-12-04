import { useState, type FormEvent } from "react";
import { Icon } from "../../components/svgIcons";
import "../styles/login/authSys.css";

type Mode = "login" | "signup";
type Theme = "light" | "dark";

type FieldProps = {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  value: string;
  onChange: (v: string) => void;
  toggle?: { shown: boolean; onToggle: () => void };
};

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  value,
  onChange,
  toggle,
}: FieldProps) {
  const inputType = toggle ? (toggle.shown ? "text" : "password") : type;
  return (
    <div className="input">
      <input
        id={id}
        name={id}
        type={inputType}
        placeholder=" "
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
      <label htmlFor={id}>{label}</label>
      {toggle && (
        <button
          type="button"
          className="eye"
          onClick={toggle.onToggle}
          aria-label={toggle.shown ? "Hide password" : "Show password"}
          aria-pressed={toggle.shown}
        >
          <Icon name={toggle.shown ? "eye-off" : "eye"} size={18} />
        </button>
      )}
    </div>
  );
}

export default function Auth() {
  const [mode, setMode] = useState<Mode>("login");
  const [theme, setTheme] = useState<Theme>("light");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");

  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(false);

  const isLogin = mode === "login";

  const switchMode = () => {
    setMode(isLogin ? "signup" : "login");
    setMessage("");
    setShowPass(false);
    setShowConfirm(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isLogin && passkey !== confirm) {
      setMessage("Passwords don't match. Check both fields and try again.");
      return;
    }
    // TODO: call your auth API here (login or sign up), then navigate on success.
    setMessage(isLogin ? "Signing you in…" : "Creating your account…");
  };

  return (
    <div className="security" data-theme={theme}>
      <span className="orb orb--a" aria-hidden="true" />
      <span className="orb orb--b" aria-hidden="true" />
      <span className="orb orb--c" aria-hidden="true" />
      <span className="orb orb--d" aria-hidden="true" />
      <span className="orb orb--e" aria-hidden="true" />
      <span className="orb orb--f" aria-hidden="true" />
      <span className="orb orb--g" aria-hidden="true" />

      <button
        type="button"
        className="themeBtn"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        aria-label={
          theme === "light" ? "Switch to dark theme" : "Switch to light theme"
        }
      >
        <Icon name={theme === "light" ? "sun" : "moon"} size={18} />
      </button>

      <div className="authBox">
        <section
          className={`loginAuth ${isLogin ? "isLogin" : "isSignup"}`}
          key={mode}
          aria-labelledby="authTitle"
        >
          <div className="badge" aria-hidden="true">
            <span>
              <Icon name={isLogin ? "lock" : "user"} size={26} />
            </span>
          </div>

          <h1 id="authTitle">{isLogin ? "Welcome" : "Create Account"}</h1>
          <p className="sub">
            {isLogin
              ? "Login to continue your journey"
              : "Start your journey with us"}
          </p>

          <form onSubmit={onSubmit} noValidate={false}>
            <Field
              id="email"
              label="Email Address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
            />
            <Field
              id="passkey"
              label="Password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              value={passkey}
              onChange={setPasskey}
              toggle={{
                shown: showPass,
                onToggle: () => setShowPass((v) => !v),
              }}
            />
            {!isLogin && (
              <Field
                id="confirm"
                label="Confirm Password"
                autoComplete="new-password"
                value={confirm}
                onChange={setConfirm}
                toggle={{
                  shown: showConfirm,
                  onToggle: () => setShowConfirm((v) => !v),
                }}
              />
            )}

            {isLogin && (
              <div className="row">
                <label className="remember">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <span className="box" aria-hidden="true" />
                  Remember me
                </label>
                <a href="/forgot-password" className="forgot">
                  Forgot Password?
                </a>
              </div>
            )}

            <button type="submit" className="loginBtn">
              {isLogin ? "Login" : "Create Account"}
            </button>
          </form>

          <p className="msg" role="status" aria-live="polite">
            {message}
          </p>

          <div className="socialAuth" role="group" aria-label="Continue with">
            <button
              type="button"
              className="social google"
              aria-label="Continue with Google"
            >
              <Icon name="google" size={20} />
            </button>
            <button
              type="button"
              className="social github"
              aria-label="Continue with GitHub"
            >
              <Icon name="github" size={20} />
            </button>
            <button
              type="button"
              className="social facebook"
              aria-label="Continue with Facebook"
            >
              <Icon name="facebook" size={20} />
            </button>
            <button
              type="button"
              className="social linkedin"
              aria-label="Continue with LinkedIn"
            >
              <Icon name="linkedin" size={20} />
            </button>
          </div>

          <div className="accountStat">
            <p>
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <button
              type="button"
              className="switchBtn"
              onClick={switchMode}
              aria-label={isLogin ? "Create an account" : "Back to login"}
            >
              <Icon name={isLogin ? "plus" : "arrow-right"} size={18} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
