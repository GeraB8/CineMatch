import { useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { Turnstile } from "@marsidev/react-turnstile";

function passwordRules(password) {
  return [
    {
      text: "Поне 6 символа",
      valid: password.length >= 6,
    },
    {
      text: "Малка латинска буква",
      valid: /[a-z]/.test(password),
    },
    {
      text: "Главна латинска буква",
      valid: /[A-Z]/.test(password),
    },
    {
      text: "Поне една цифра",
      valid: /[0-9]/.test(password),
    },
  ];
}

export default function AuthForm({
  recovery = false,
  onRecoveryComplete,
  initialMode = "login",
  notice = "",
}) {
  const [mode, setMode] = useState(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [passwordUpdated, setPasswordUpdated] =
    useState(false);

  const submitting = useRef(false);

  const currentMode = recovery ? "reset" : mode;

  const isRegister = currentMode === "register";
  const isForgot = currentMode === "forgot";
  const isReset = currentMode === "reset";

  const needsNewPassword = isRegister || isReset;
  const rules = passwordRules(password);
  const [captchaToken, setCaptchaToken] =
  useState("");

const captchaRef = useRef(null);

const captchaSiteKey =
  import.meta.env.VITE_TURNSTILE_SITE_KEY;

  function changeMode(nextMode) {
    if (submitting.current) return;

    setMode(nextMode);
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
    setFeedback(null);
    setCaptchaToken("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current) return;

    setFeedback(null);

    if (isRegister) {
      const trimmedName = name.trim();

      if (
        trimmedName.length < 2 ||
        trimmedName.length > 80
      ) {
        setFeedback({
          type: "error",
          text: "Името трябва да съдържа между 2 и 80 символа.",
        });

        return;
      }
    }

    if (needsNewPassword) {
      if (!rules.every((rule) => rule.valid)) {
        setFeedback({
          type: "error",
          text: "Паролата трябва да изпълнява всички показани изисквания.",
        });

        return;
      }

      if (password !== confirmation) {
        setFeedback({
          type: "error",
          text: "Двете пароли не съвпадат.",
        });

        return;
      }
    }
    if (!isReset && !captchaToken) {
  setFeedback({
    type: "error",
    text: "Изчакай проверката срещу ботове.",
  });

  return;
}
    submitting.current = true;
    setBusy(true);

    try {
      if (isForgot) {
        const redirectUrl = new URL(
          "/",
          window.location.origin
        );

        redirectUrl.searchParams.set("reset", "1");

        const { error } =
          await supabase.auth.resetPasswordForEmail(
            email.trim(),
            {
              redirectTo: redirectUrl.toString(),
            }
          );

        if (error) throw error;

        setFeedback({
          type: "success",
          text:
            "Ако има акаунт с този имейл, ще получиш " +
            "връзка за нова парола. Провери и папката „Спам“.",
        });

        return;
      }

      if (isReset) {
        const { error } =
          await supabase.auth.updateUser({
            password,
          });

        if (error) throw error;

        setPassword("");
        setConfirmation("");
        setPasswordUpdated(true);

        return;
      }

      if (isRegister) {
        const { data, error } =
  await supabase.auth.signUp({
    email: email.trim(),
    password,

    options: {
      captchaToken,

      data: {
        full_name: name.trim(),
      },
    },
  });

        if (error) throw error;

        if (!data.session) {
          setPassword("");
          setConfirmation("");

          setFeedback({
            type: "success",
            text:
              "Провери имейла си за потвърждение " +
              "на регистрацията. След това влез в профила си.",
          });
        }

        return;
      }

      const { error } =
  await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,

    options: {
      captchaToken,
    },
  });

      if (error) throw error;
    } catch (error) {
      let text;

      if (error.status === 429) {
        text =
          "Твърде много опити. Изчакай малко и опитай отново.";
      } else if (
        error.name === "AuthRetryableFetchError"
      ) {
        text =
          "Няма връзка със сървъра. Провери интернет връзката си.";
      } else if (isForgot) {
        text =
          "Заявката за възстановяване не успя. " +
          "Изчакай малко и опитай отново.";
      } else if (isReset) {
        text =
          "Паролата не беше променена. Използвай нова парола, " +
          "различна от старата. Ако връзката е изтекла, " +
          "поискай нов имейл за възстановяване.";
      } else if (
        error.code === "email_not_confirmed"
      ) {
        text =
          "Първо потвърди имейла си чрез изпратената връзка.";
      } else if (!isRegister) {
        text =
          "Входът не успя. Провери имейла и паролата си.";
      } else {
        text =
          "Регистрацията не успя. Провери въведените данни. " +
          "Ако вече имаш акаунт, използвай „Вход“ " +
          "или „Забравена парола“.";
      }

      setFeedback({
        type: "error",
        text,
      });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function resendConfirmation() {
  if (submitting.current) return;

  if (!email.trim()) {
    setFeedback({
      type: "error",
      text: "Първо въведи имейла си.",
    });

    return;
  }

  submitting.current = true;
  setBusy(true);
  setFeedback(null);

  try {
    const { error } =
  await supabase.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: redirectUrl.toString(),
      captchaToken,
    }
  );
    if (error) throw error;

    setFeedback({
      type: "success",
      text:
        "Заявката е приета. Ако акаунтът очаква потвърждение, " +
        "провери входящата поща и „Спам“.",
    });
  } catch (error) {
    console.error("Confirmation email:", {
      code: error.code,
      status: error.status,
      message: error.message,
    });

    setFeedback({
      type: "error",
      text:
        "Повторното изпращане не успя. " +
        "Изчакай малко и опитай отново.",
    });
  } 
   finally {
  if (!isReset) {
    setCaptchaToken("");
    captchaRef.current?.reset();
  }

  submitting.current = false;
  setBusy(false);

  }
}
  if (passwordUpdated) {
    return (
      <section className="panel narrow auth-panel">
        <h1>Паролата е променена</h1>

        <p role="status">
          Вече можеш да използваш новата си парола.
        </p>

        <button
          type="button"
          onClick={onRecoveryComplete}
        >
          Към CineMatch
        </button>
      </section>
    );
  }

  const heading = isReset
    ? "Задай нова парола"
    : isForgot
      ? "Забравена парола"
      : isRegister
        ? "Създай профил"
        : "Добре дошъл отново";

  const submitText = isReset
    ? "Запази новата парола"
    : isForgot
      ? "Изпрати връзка"
      : isRegister
        ? "Регистрация"
        : "Вход";

  return (
    <section className="panel narrow auth-panel">
      <h1>{heading}</h1>

      <p className="muted">
        {isReset
          ? "Избери нова парола за профила си."
          : isForgot
            ? "Въведи имейла, с който си регистриран."
            : "Запазвай филми и сериали в собствените си списъци."}
      </p>

      {notice && (
        <p className="auth-feedback">
          {notice}
        </p>
      )}

      {!recovery && !isForgot && (
        <div
          className="auth-switch"
          aria-label="Вход или регистрация"
        >
          <button
            type="button"
            className={
              mode === "login" ? "" : "secondary"
            }
            aria-pressed={mode === "login"}
            disabled={busy}
            onClick={() => changeMode("login")}
          >
            Вход
          </button>

          <button
            type="button"
            className={
              isRegister ? "" : "secondary"
            }
            aria-pressed={isRegister}
            disabled={busy}
            onClick={() => changeMode("register")}
          >
            Регистрация
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        aria-busy={busy}
      >
        {isRegister && (
          <label>
            Име

            <input
              type="text"
              autoComplete="name"
              value={name}
              minLength={2}
              maxLength={80}
              disabled={busy}
              onChange={(event) =>
                setName(event.target.value)
              }
              required
            />
          </label>
        )}

        {!isReset && (
          <label>
            Имейл

            <input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              disabled={busy}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              required
            />
          </label>
        )}

        {!isForgot && (
          <div className="auth-field">
            <label htmlFor="auth-password">
              {isReset ? "Нова парола" : "Парола"}
            </label>

            <div className="auth-password">
              <input
                id="auth-password"
                type={
                  showPassword ? "text" : "password"
                }
                autoComplete={
                  needsNewPassword
                    ? "new-password"
                    : "current-password"
                }
                minLength={
                  needsNewPassword ? 6: undefined
                }
                aria-describedby={
                  needsNewPassword
                    ? "auth-password-rules"
                    : undefined
                }
                value={password}
                disabled={busy}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                required
              />

              <button
                type="button"
                className="secondary"
                aria-pressed={showPassword}
                disabled={busy}
                onClick={() =>
                  setShowPassword(
                    (current) => !current
                  )
                }
              >
                {showPassword
                  ? "Скрий"
                  : "Покажи"}
              </button>
            </div>
          </div>
        )}

        {needsNewPassword && (
          <>
            <ul
              id="auth-password-rules"
              className="auth-rules"
            >
              {rules.map((rule) => (
                <li
                  key={rule.text}
                  className={
                    rule.valid ? "is-met" : ""
                  }
                >
                  {rule.valid
                    ? "Покрито: "
                    : "Изисква се: "}
                  {rule.text}
                </li>
              ))}
            </ul>

            <label>
              Потвърди паролата

              <input
                type={
                  showPassword ? "text" : "password"
                }
                autoComplete="new-password"
                value={confirmation}
                disabled={busy}
                onChange={(event) =>
                  setConfirmation(
                    event.target.value
                  )
                }
                required
              />
            </label>
          </>
        )}

        {feedback && (
          <p
            className={
              `auth-feedback ${
                feedback.type === "error"
                  ? "auth-error"
                  : "auth-success"
              }`
            }
            role={
              feedback.type === "error"
                ? "alert"
                : "status"
            }
          >
            {feedback.text}
          </p>
        )}
        {!isReset && (
  captchaSiteKey ? (
    <Turnstile
      key={currentMode}
      ref={captchaRef}
      siteKey={captchaSiteKey}
      options={{
        theme: "dark",
        size: "flexible",
      }}
      onSuccess={(token) =>
        setCaptchaToken(token)
      }
      onExpire={() =>
        setCaptchaToken("")
      }
      onError={() => {
        setCaptchaToken("");

        setFeedback({
          type: "error",
          text:
            "Проверката срещу ботове не се зареди. " +
            "Провери връзката и обнови страницата.",
        });
      }}
    />
  ) : (
    <p role="alert">
      Липсва VITE_TURNSTILE_SITE_KEY.
      Провери .env.local и рестартирай Vite.
    </p>
  )
)}
        <button
  type="submit"
  disabled={
    busy || (!isReset && !captchaToken)
  }
>
  {busy ? "Изчакай..." : submitText}
</button>
      </form>
      {isRegister && (
  <button
    type="button"
    className="secondary auth-footer-button"
    disabled={busy}
    onClick={resendConfirmation}
  >
    Изпрати потвърждението отново
  </button>
)}

      {!recovery && (
        <button
          type="button"
          className="secondary auth-footer-button"
          disabled={busy}
          onClick={() =>
            changeMode(
              isForgot ? "login" : "forgot"
            )
          }
        >
          {isForgot
            ? "Обратно към входа"
            : "Забравена парола?"}
        </button>
      )}
    </section>
  );
}