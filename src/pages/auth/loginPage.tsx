import { useState, type FormEvent } from "react";
import { Icon } from "../../components/svgIcons";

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
    <div className="relative mb-4">
      <input
        id={id}
        name={id}
        type={inputType}
        placeholder=" "
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="peer h-[54px] w-full rounded-[14px] border-0 bg-[var(--surface)] px-4 pb-0 pl-4 pr-[46px] pt-[18px] text-[0.86rem] text-[var(--text)] shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)] outline-none transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      />
      <label
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.82rem] text-[var(--muted)] transition-all duration-[180ms] peer-focus:top-[11px] peer-focus:translate-y-0 peer-focus:text-[0.62rem] peer-focus:font-medium peer-focus:text-[var(--accent)] peer-[:not(:placeholder-shown)]:top-[11px] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[0.62rem] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[var(--accent)]"
        htmlFor={id}
      >
        {label}
      </label>
      {toggle && (
        <button
          type="button"
          className="absolute right-[10px] top-1/2 grid h-[34px] w-[34px] -translate-y-1/2 place-items-center rounded-full border-0 bg-transparent text-[var(--muted)] hover:text-[var(--accent)]"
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
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[var(--page)] text-[var(--text)] transition-[background,color] duration-300 [--accent:var(--ms-primary,#47796b)] [--accent-soft:rgba(var(--ms-primary-rgb,71,121,107),0.22)] [--surface:var(--ms-surface,#fff)] [--text:var(--ms-text-main,#1d2b26)] [--muted:var(--ms-text-muted,#52635b)] [--sd:rgba(29,55,45,0.1)] [--sl:rgba(255,255,255,0.9)] [--page:var(--ms-bg,#f4f7f5)] data-[theme=dark]:[--accent:#8fb9a8] data-[theme=dark]:[--accent-soft:rgba(143,185,168,0.32)] data-[theme=dark]:[--surface:#1d2823] data-[theme=dark]:[--text:#e8efeb] data-[theme=dark]:[--muted:#b2c0b8] data-[theme=dark]:[--sd:rgba(0,0,0,0.55)] data-[theme=dark]:[--sl:rgba(255,255,255,0.06)] data-[theme=dark]:[--page:#151d19] [&_*]:box-border [&_button]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-[var(--accent)] [&_:focus-visible]:outline-offset-[3px]"
      data-theme={theme}
    >
      <button
        type="button"
        className="absolute right-5 top-5 z-[2] grid h-[42px] w-[42px] place-items-center rounded-full border-0 bg-[var(--surface)] text-[var(--accent)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-shadow active:shadow-[inset_3px_3px_6px_var(--sd),inset_-3px_-3px_6px_var(--sl)]"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        aria-label={
          theme === "light" ? "Switch to dark theme" : "Switch to light theme"
        }
      >
        <Icon name={theme === "light" ? "sun" : "moon"} size={18} />
      </button>

      <div className="relative z-[1] h-[600px] w-full max-w-[390px] rounded-[20px] border border-[rgba(32,54,48,0.08)] bg-[var(--surface)] shadow-[10px_10px_24px_var(--sd),-10px_-10px_24px_var(--sl)] max-[420px]:h-auto max-[420px]:min-h-[600px]">
        <section
          className="flex h-full w-full flex-col px-[34px] py-10 max-[420px]:px-[22px] max-[420px]:pb-[26px] max-[420px]:pt-[34px]"
          key={mode}
          aria-labelledby="authTitle"
        >
          <div
            className="mx-auto mb-[18px] grid h-[88px] w-[88px] place-items-center rounded-full border border-[var(--accent-soft)] p-2"
            aria-hidden="true"
          >
            <span className="grid h-[66px] w-[66px] place-items-center rounded-full bg-[var(--surface)] text-[var(--accent)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)]">
              <Icon name={isLogin ? "lock" : "user"} size={26} />
            </span>
          </div>

          <h1
            className="text-center text-[1.65rem] font-semibold tracking-[-0.01em]"
            id="authTitle"
          >
            {isLogin ? "Welcome" : "Create Account"}
          </h1>
          <p className="mb-[26px] mt-1 text-center text-[0.76rem] text-[var(--muted)]">
            {isLogin
              ? "Login to continue your journey"
              : "Start your journey with us"}
          </p>

          <form
            className="flex w-full flex-col"
            onSubmit={onSubmit}
            noValidate={false}
          >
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
              <div className="mb-4 flex h-[30px] items-center justify-between gap-3 text-[0.74rem]">
                <label className="relative inline-flex cursor-pointer items-center gap-2 text-[var(--muted)]">
                  <input
                    className="peer absolute h-0 w-0 opacity-0"
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <span
                    className="relative h-[17px] w-[17px] rounded-[5px] bg-[var(--surface)] shadow-[inset_2px_2px_4px_var(--sd),inset_-2px_-2px_4px_var(--sl)] after:absolute after:left-[5px] after:top-[2px] after:h-2 after:w-1 after:rotate-45 after:scale-0 after:border-b-2 after:border-r-2 after:border-[var(--accent)] after:transition-transform peer-checked:after:scale-100 peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)] peer-focus-visible:outline-offset-2"
                    aria-hidden="true"
                  />
                  Remember me
                </label>
                <a
                  href="/forgot-password"
                  className="font-semibold text-[var(--accent)] no-underline hover:underline"
                >
                  Forgot Password?
                </a>
              </div>
            )}

            <button
              type="submit"
              className="mt-auto h-[52px] w-full rounded-[10px] border-0 bg-[var(--accent)] text-[0.88rem] font-semibold text-white shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px active:translate-y-0 active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
            >
              {isLogin ? "Login" : "Create Account"}
            </button>
          </form>

          <p
            className="mt-3 h-6 text-center text-[0.76rem] text-[var(--accent)]"
            role="status"
            aria-live="polite"
          >
            {message}
          </p>

          <div
            className="my-[10px] mb-[6px] flex justify-center gap-[14px]"
            role="group"
            aria-label="Continue with"
          >
            <button
              type="button"
              className="grid h-[46px] w-[46px] place-items-center rounded-full border-0 bg-[var(--surface)] text-[var(--text)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px active:translate-y-0 active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
              aria-label="Continue with Google"
            >
              <Icon name="google" size={20} />
            </button>
            <button
              type="button"
              className="grid h-[46px] w-[46px] place-items-center rounded-full border-0 bg-[var(--surface)] text-[var(--text)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px active:translate-y-0 active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
              aria-label="Continue with GitHub"
            >
              <Icon name="github" size={20} />
            </button>
            <button
              type="button"
              className="grid h-[46px] w-[46px] place-items-center rounded-full border-0 bg-[var(--surface)] text-[var(--text)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px active:translate-y-0 active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
              aria-label="Continue with Facebook"
            >
              <Icon name="facebook" size={20} />
            </button>
            <button
              type="button"
              className="grid h-[46px] w-[46px] place-items-center rounded-full border-0 bg-[var(--surface)] text-[var(--text)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-[transform,box-shadow] duration-150 hover:-translate-y-px active:translate-y-0 active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
              aria-label="Continue with LinkedIn"
            >
              <Icon name="linkedin" size={20} />
            </button>
          </div>

          <div className="mt-auto flex h-10 items-center justify-center gap-[14px]">
            <p className="text-[0.76rem] text-[var(--muted)]">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full border-0 bg-[var(--surface)] text-[1.2rem] font-semibold leading-none text-[var(--accent)] shadow-[5px_5px_12px_var(--sd),-5px_-5px_12px_var(--sl)] transition-shadow active:shadow-[inset_5px_5px_10px_var(--sd),inset_-5px_-5px_10px_var(--sl)]"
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
