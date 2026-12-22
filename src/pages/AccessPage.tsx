import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Plus,
  Check,
  Eye,
  EyeOff,
  FileText,
  Search,
  Scale,
  PenLine,
  FolderOpen,
  Pause,
  Play,
  Mail,
} from "lucide-react";
import {
  auth,
  googleSignIn,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from "../lib/auth";
import { useReducedMotion } from "motion/react";
import { useSiteSettings } from "../lib/siteSettings";
import "./access.css";

const goals = [
  [
    Scale,
    "Review contracts",
    "Compare obligations and check the source text.",
    "/document-analysis",
  ],
  [
    Search,
    "Research a legal question",
    "Explore judgments and verify citations.",
    "/legal-research",
  ],
  [
    PenLine,
    "Draft documents",
    "Prepare a first draft for review.",
    "/generator",
  ],
  [
    FolderOpen,
    "Organise matters",
    "Keep documents and case notes together.",
    "/dashboard",
  ],
] as const;
const scenes = [
  [
    "See the wording behind each finding.",
    "Compare the obligations in a consulting agreement.",
    "Consulting agreement.pdf",
    "Located the termination clause",
    "Compared notice periods",
    "Client · 30 days",
    "Consultant · 60 days",
    "The consultant must give twice as much notice. Would 30 days work for both parties?",
  ],
  [
    "Turn a question into a research plan.",
    "Keep each authority connected to the question you started with.",
    "Research notes",
    "Identified the issue",
    "Listed sources to verify",
    "Original judgment",
    "Subsequent decisions",
    "Check the court, date and relevant paragraphs before relying on a citation.",
  ],
  [
    "Move from review to first draft.",
    "Prepare a revision and decide what to share with your team.",
    "Draft revision.docx",
    "Reviewed your notes",
    "Prepared a proposed revision",
    "Clause 4 · Termination",
    "Draft for discussion",
    "Either party may terminate this agreement by giving 30 days’ written notice.",
  ],
];
function Showcase() {
  const [slide, set] = useState(0),
    [paused, pause] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (paused || reduced) return;
    const timer = setTimeout(() => set((slide + 1) % scenes.length), 8500);
    return () => clearTimeout(timer);
  }, [paused, reduced, slide]);
  const [title, copy, file, a, b, c, d, result] = scenes[slide];
  return (
    <aside className="access-show" data-paused={paused}>
      <div key={slide} className="access-story">
        <div className="access-visual">
          <div className="mock-file">
            <small>Sample workspace</small>
            <div>
              <FileText />
              {file}
            </div>
            {[a, b, c, d].map((line, i) => (
              <div className={"log-row row-" + i} key={line}>
                {i < 2 ? <Search /> : <FileText />}
                {line}
                <Check />
              </div>
            ))}
            <p>{result}</p>
          </div>
        </div>
        <div className="slide-caption">
          <h2>{title}</h2>
          <p>{copy}</p>
        </div>
      </div>
      <div className="access-dots">
        {scenes.map((s, i) => (
          <button
            key={i}
            aria-label={"Preview " + (i + 1)}
            aria-pressed={slide === i}
            onClick={() => set(i)}
          />
        ))}
        {!reduced && (
          <button
            aria-label={paused ? "Play preview" : "Pause preview"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        )}
      </div>
    </aside>
  );
}
type Step =
  "tasks" | "choice" | "email" | "password" | "reset" | "resetSent" | "verify";
const messages: Record<string, string> = {
  "auth/invalid-credential": "Check your email and password or try Google.",
  "auth/wrong-password": "Check your email and password or try Google.",
  "auth/user-not-found": "Check your email and password or try Google.",
  "auth/email-already-in-use":
    "This email already has an account. Sign in instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password":
    "Choose a stronger password with at least six characters.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled.",
  "auth/popup-blocked": "Allow pop-ups for this site to continue with Google.",
  "auth/network-request-failed":
    "Check your internet connection and try again.",
  "auth/too-many-requests": "Too many attempts. Please wait and try again.",
};
function Brand() {
  return (
    <a className="access-brand" href="/">
      <img src="/favicon.svg?v=original" alt="" width="26" />
      Legal Advisories
    </a>
  );
}
export function AccessPage({ signup }: { signup: boolean }) {
  const site = useSiteSettings().site;
  const signupAllowed = site.signupEnabled !== false;
  const googleAllowed = site.googleLoginEnabled !== false;
  const emailAllowed = site.emailLoginEnabled !== false;
  const [step, set] = useState<Step>(signup ? "tasks" : "choice");
  const [chosen, choose] = useState<number[]>([]);
  const [email, mail] = useState(""),
    [password, pass] = useState(""),
    [name, rename] = useState(""),
    [visible, reveal] = useState(false),
    [accepted, accept] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const destination =
    signup && chosen.length === 1 ? goals[chosen[0]][3] : "/dashboard";
  const enter = () => location.replace(destination);
  useEffect(() => {
    document.title = (signup ? "Sign up" : "Sign in") + " · Legal Advisories";
  }, [signup]);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, [step]);
  function go(next: Step) {
    warn("");
    reveal(false);
    pass("");
    set(next);
  }
  function back() {
    if (step === "reset") go("password");
    else if (step === "password") go("email");
    else if (step === "email" || step === "resetSent") go("choice");
    else if (step === "choice" && signup) go("tasks");
    else location.assign("/");
  }
  async function submit(google = false) {
    if (busy) return;
    if (!google && step === "email") {
      go("password");
      return;
    }
    if (signup && !signupAllowed) {
      warn("New sign-ups are currently closed. Please sign in with an existing account or contact support.");
      return;
    }
    if (google && !googleAllowed) {
      warn("Google sign-in is currently unavailable. Please use email and password.");
      return;
    }
    if (!google && !emailAllowed && step !== "reset") {
      warn("Email sign-in is currently unavailable. Please use Google or contact support.");
      return;
    }
    if (signup && !accepted) {
      warn("Please review and accept the terms before creating your account.");
      return;
    }
    wait(true);
    warn("");
    try {
      if (google) {
        const user = await googleSignIn();
        // Popup cancel/block par googleSignIn null deta hai — dashboard
        // redirect mat karo, yahin ruk kar dobara try karne do.
        if (!user) return;
        enter();
        return;
      }
      if (step === "reset") {
        await sendPasswordResetEmail(auth, email.trim());
        go("resetSent");
        return;
      }
      if (!signup) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        enter();
        return;
      }
      const { user } = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      go("verify");
      const [profile, verification] = await Promise.allSettled([
        updateProfile(user, { displayName: name.trim() }),
        sendEmailVerification(user),
      ]);
      if (verification.status === "rejected")
        warn(
          "Your account was created, but the verification email could not be sent.",
        );
      else if (profile.status === "rejected")
        warn(
          "Your account was created, but your display name could not be saved.",
        );
    } catch (e: any) {
      warn(
        messages[e?.code] ||
          "Unable to continue. Please try again or contact support.",
      );
    } finally {
      wait(false);
    }
  }
  if (step === "tasks")
    return (
      <main className="access setup">
        <div
          className="setup-meter"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={chosen.length ? 33 : 10}
        >
          <i style={{ width: chosen.length ? "33%" : "10%" }} />
        </div>
        <header>
          <a href="/" aria-label="Back home">
            <ArrowLeft />
          </a>
          <Brand />
          <a href="/contact">
            <CalendarDays />
            Book a demo
          </a>
        </header>
        <section>
          <h1>
            What would you like
            <br />
            to work on first?
          </h1>
          <p>Choose one or more tasks.</p>
          <div className="goal-list">
            {goals.map(([Icon, label, detail], i) => (
              <label key={label}>
                <input
                  type="checkbox"
                  checked={chosen.includes(i)}
                  onChange={(e) =>
                    choose(
                      e.target.checked
                        ? [...chosen, i]
                        : chosen.filter((x) => x !== i),
                    )
                  }
                />
                <Icon />
                <span>
                  {label}
                  <small>{detail}</small>
                </span>
                {chosen.includes(i) ? <Check /> : <Plus />}
              </label>
            ))}
          </div>
          <button
            className="access-primary"
            disabled={!chosen.length}
            onClick={() => go("choice")}
          >
            Continue
          </button>
          <p>
            Already have an account? <a href="/login">Sign in</a>
          </p>
        </section>
        <footer>Legal research · Contract review · Document drafting</footer>
      </main>
    );
  const confirmation = step === "verify" || step === "resetSent";
  return (
    <main className="access access-grid">
      <Showcase />
      <section className="access-panel">
        <div className="access-top">
          {!confirmation ? (
            <button
              aria-label={
                step === "choice" && !signup ? "Back home" : "Go back"
              }
              disabled={busy}
              onClick={back}
            >
              <ArrowLeft />
            </button>
          ) : (
            <span />
          )}
          <Brand />
          <span />
        </div>
        <div className="access-center">
          <form
            key={step}
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h1>
              {confirmation ? (
                step === "verify" ? (
                  "Account created"
                ) : (
                  "Check your email"
                )
              ) : step === "reset" ? (
                "Reset your password"
              ) : step === "password" ? (
                signup ? (
                  "Create your account"
                ) : (
                  "Enter your password"
                )
              ) : signup ? (
                "Join Legal Advisories"
              ) : (
                <>
                  Welcome to
                  <br />
                  Legal Advisories
                </>
              )}
            </h1>
            {step === "choice" && (
              <>
                {signup && (
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(e) => {
                        accept(e.target.checked);
                        warn("");
                      }}
                    />
                    <span>
                      I agree to the <Policies />.
                    </span>
                  </label>
                )}
                {signup && !signupAllowed ? (
                  <p role="status">
                    New sign-ups are currently closed.{" "}
                    <a href="/login">Sign in</a> with an existing account.
                  </p>
                ) : (
                  <>
                    {googleAllowed && (
                      <button
                        className="access-primary"
                        type="button"
                        disabled={busy}
                        onClick={() => submit(true)}
                      >
                        <img src="/apps/google.svg" width="18" alt="" />
                        Continue with Google
                      </button>
                    )}
                    {googleAllowed && emailAllowed && (
                      <div className="access-or">or</div>
                    )}
                    {emailAllowed && (
                      <button
                        type="button"
                        className="access-secondary"
                        disabled={busy}
                        onClick={() => {
                          if (signup && !accepted) {
                            warn(
                              "Please review and accept the terms before continuing.",
                            );
                            return;
                          }
                          go("email");
                        }}
                      >
                        Continue with email
                      </button>
                    )}
                    {!googleAllowed && !emailAllowed && (
                      <p role="status">
                        Sign-in is temporarily unavailable. Please contact
                        support.
                      </p>
                    )}
                  </>
                )}
                {!signup && (
                  <p>
                    By continuing you agree to the
                    <br />
                    <Policies />.
                  </p>
                )}
                {(signup || signupAllowed) && (
                  <p>
                    {signup
                      ? "Already have an account?"
                      : "New to Legal Advisories?"}{" "}
                    <a href={signup ? "/login" : "/signup"}>
                      {signup ? "Sign in" : "Sign up"}
                    </a>
                  </p>
                )}
              </>
            )}
            {(step === "email" || step === "reset") && (
              <label className="access-field">
                Email
                <input
                  ref={input}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => mail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
            )}
            {step === "password" && (
              <>
                <button
                  type="button"
                  className="edit-email"
                  onClick={() => go("email")}
                >
                  {email} · Edit
                </button>
                {signup && (
                  <label className="access-field">
                    Full name
                    <input
                      required
                      ref={input}
                      value={name}
                      autoComplete="name"
                      pattern=".*\S.*"
                      onChange={(e) => rename(e.target.value)}
                      placeholder="Your name"
                    />
                  </label>
                )}
                <label className="access-field">
                  Password
                  <input
                    ref={signup ? undefined : input}
                    type={visible ? "text" : "password"}
                    autoComplete={signup ? "new-password" : "current-password"}
                    required
                    minLength={signup ? 6 : 1}
                    value={password}
                    onChange={(e) => pass(e.target.value)}
                    placeholder={
                      signup ? "At least 6 characters" : "Your password"
                    }
                  />
                  <button
                    aria-label={visible ? "Hide password" : "Show password"}
                    type="button"
                    onClick={() => reveal(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </label>
                {!signup && (
                  <button
                    type="button"
                    className="reset-link"
                    onClick={() => go("reset")}
                  >
                    Forgot password?
                  </button>
                )}
              </>
            )}
            {confirmation ? (
              <>
                <p role="status">
                  {step === "resetSent"
                    ? "If this email has an account, follow the reset link in your inbox."
                    : busy
                      ? "Preparing verification…"
                      : error ||
                        "Open the verification link sent to " + email + "."}
                </p>
                <button
                  className="access-primary"
                  type="button"
                  disabled={busy}
                  onClick={() => (step === "verify" ? enter() : go("choice"))}
                >
                  {step === "verify" ? "Open workspace" : "Back to sign in"}
                </button>
              </>
            ) : (
              step !== "choice" && (
                <>
                  <button
                    className="access-primary"
                    type="submit"
                    disabled={busy}
                  >
                    {busy
                      ? "Please wait…"
                      : step === "email"
                        ? "Continue"
                        : step === "reset"
                          ? "Send reset link"
                          : signup
                            ? "Create account"
                            : "Sign in"}
                  </button>
                  <button
                    className="access-secondary"
                    type="button"
                    disabled={busy}
                    onClick={back}
                  >
                    Back
                  </button>
                </>
              )
            )}
            {error && !confirmation && (
              <p className="access-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
function Policies() {
  return (
    <>
      <a href="/terms" target="_blank" rel="noopener">
        Terms of Service
      </a>{" "}
      and{" "}
      <a href="/privacy-policy" target="_blank" rel="noopener">
        Privacy Policy
      </a>
    </>
  );
}
