// S23 Settings: your account email, light or dark, and changing your password. (Deleting the account has
// a server route already, DELETE /api/me; its screen isn't built.)
import { useState, type FormEvent } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useAuth } from "../auth";
import { api } from "../data";
import { Button } from "../components/ui/Button";
import { toast } from "../components/ui/feedback";
import { PasswordField } from "../components/ui/inputs";
import { cn } from "../lib/cn";
import { setThemeChoice, themeChoice, type ThemeChoice } from "../lib/theme";

export function Settings() {
  const { user } = useAuth();
  return (
    <>
      <h1 className="text-xl">Settings</h1>
      <div className="mt-6 flex max-w-140 flex-col gap-6">
        <section aria-labelledby="account" className="rounded-lg border border-border bg-app p-6">
          <h2 id="account" className="text-lg">
            Account
          </h2>
          <p className="mt-3 text-xs text-muted">Email</p>
          <p className="text-sm break-all">{user?.email}</p>
        </section>
        <Appearance />
        <ChangePassword />
      </div>
    </>
  );
}

const THEMES: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Match my computer", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** Light or dark: plain radio buttons (arrow keys move between them), drawn as one segmented control. */
function Appearance() {
  const [choice, setChoice] = useState(themeChoice);
  const pick = (next: ThemeChoice) => {
    setChoice(next);
    setThemeChoice(next);
  };
  return (
    <section aria-labelledby="appearance" className="rounded-lg border border-border bg-app p-6">
      <h2 id="appearance" className="text-lg">
        Appearance
      </h2>
      <p className="mt-1 text-sm text-muted">Light or dark, in this browser. Your designs keep their own colours.</p>
      <fieldset className="mt-4">
        <legend className="sr-only">Theme</legend>
        <div className="inline-flex flex-wrap gap-1 rounded-md border border-border bg-surface p-1">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-sm px-3 py-1.5 text-sm has-focus-visible:ring-2 has-focus-visible:ring-accent",
                choice === value ? "bg-accent-soft font-semibold text-accent" : "text-fg hover:bg-surface-hover",
              )}
            >
              <input type="radio" name="theme" value={value} checked={choice === value} onChange={() => pick(value)} className="sr-only" />
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await api.changePassword(current, next);
      setCurrent("");
      setNext("");
      setDone(true);
      toast("Password changed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't change it. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="password" className="rounded-lg border border-border bg-app p-6">
      <h2 id="password" className="text-lg">
        Change password
      </h2>
      <p className="mt-1 text-sm text-muted">Type your current password first, so nobody else at this computer can change it.</p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4" noValidate>
        {error && (
          <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-md border border-border bg-surface px-3 py-2 text-sm">
            Your password is changed. Use the new one next time you log in.
          </p>
        )}
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          disabled={busy}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={next}
          onChange={(e) => setNext(e.target.value)}
          disabled={busy}
        />
        <div>
          <Button type="submit" variant="primary" loading={busy} disabled={!current || !next}>
            Change password
          </Button>
        </div>
      </form>
    </section>
  );
}
