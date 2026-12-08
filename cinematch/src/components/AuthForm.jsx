import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function AuthForm() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            "Check your email to confirm your account, then log in."
          );
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode((current) =>
      current === "login" ? "register" : "login"
    );
    setMessage("");
  }

  return (
    <section className="panel narrow">
      <h1>
        {mode === "login"
          ? "Welcome back"
          : "Create your CineMatch account"}
      </h1>

      <p>Log in to save movies and series to your watchlist.</p>

      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            autoComplete={
              mode === "login"
                ? "current-password"
                : "new-password"
            }
            minLength={8}
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
          />
        </label>

        <button disabled={busy} type="submit">
          {busy
            ? "Please wait..."
            : mode === "login"
              ? "Log in"
              : "Register"}
        </button>
      </form>

      {message && <p role="status">{message}</p>}

      <button
        className="secondary"
        type="button"
        onClick={switchMode}
        disabled={busy}
      >
        {mode === "login"
          ? "Create an account"
          : "I already have an account"}
      </button>
    </section>
  );
}