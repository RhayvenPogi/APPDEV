import { useState } from "react";
import "./Chat.css";

const API = "http://localhost:8080";

export default function Auth({ onAuth }) {
    const [mode, setMode]               = useState("login"); // "login" | "register"
    const [username, setUsername]       = useState("");
    const [password, setPassword]       = useState("");
    const [displayName, setDisplayName] = useState("");
    const [error, setError]             = useState("");
    const [loading, setLoading]         = useState(false);
    const [dark, setDark]               = useState(false);

    const submit = async () => {
        if (!username.trim() || !password.trim()) return;
        setLoading(true);
        setError("");

        const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
        const body = mode === "login"
            ? { username, password }
            : { username, password, displayName: displayName.trim() || username };

        try {
            const res = await fetch(API + endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "Something went wrong");
                return;
            }
            onAuth(data); // pass { token, username, displayName } up to App
        } catch {
            setError("Could not reach server");
        } finally {
            setLoading(false);
        }
    };

    const switchMode = () => {
        setMode(m => m === "login" ? "register" : "login");
        setError("");
        setUsername("");
        setPassword("");
        setDisplayName("");
    };

    return (
        <div className={`app-root ${dark ? "dark" : "light"}`}>
            <div className="join-wrapper">
                <div className="join-card">

                    {/* Brand row */}
                    <div className="join-card-top">
                        <div className="join-brand">
                            <div className="brand-icon">
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                                    <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.921 1.408 5.53 3.618 7.26V22l3.305-1.815A10.8 10.8 0 0012 20.486c5.523 0 10-4.144 10-9.243S17.523 2 12 2z"/>
                                </svg>
                            </div>
                            <span className="brand-name">PogiChat</span>
                        </div>
                        <button className="theme-toggle" onClick={() => setDark(d => !d)}>
                            {dark ? <SunIcon /> : <MoonIcon />}
                        </button>
                    </div>

                    <h1 className="join-heading">
                        {mode === "login" ? "Welcome back" : "Create account"}
                    </h1>
                    <p className="join-desc">
                        {mode === "login"
                            ? "Sign in to continue chatting."
                            : "Register to join PogiChat."}
                    </p>

                    {error && <div className="auth-error">{error}</div>}

                    <label className="field-label">Username</label>
                    <input
                        className="join-input"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && submit()}
                        placeholder="e.g. alice"
                        autoFocus
                        autoComplete="username"
                    />

                    {mode === "register" && (
                        <>
                            <label className="field-label">Display name</label>
                            <input
                                className="join-input"
                                value={displayName}
                                onChange={e => setDisplayName(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && submit()}
                                placeholder="e.g. Pedro De Guzman"
                                autoComplete="name"
                            />
                        </>
                    )}

                    <label className="field-label">Password</label>
                    <input
                        className="join-input"
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && submit()}
                        placeholder="••••••••"
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />

                    <button
                        className="join-btn"
                        disabled={!username.trim() || !password.trim() || loading}
                        onClick={submit}
                    >
                        {loading
                            ? "Please wait…"
                            : mode === "login" ? "Sign in" : "Register"}
                    </button>

                    <p className="auth-switch">
                        {mode === "login" ? "No account? " : "Already have one? "}
                        <button className="auth-switch-btn" onClick={switchMode}>
                            {mode === "login" ? "Register" : "Sign in"}
                        </button>
                    </p>

                </div>
            </div>
        </div>
    );
}

function SunIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
    );
}