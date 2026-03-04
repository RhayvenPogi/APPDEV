import { useEffect, useState, useRef } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import "./Chat.css";

export default function Chat() {
    const [name, setName] = useState("");
    const [joined, setJoined] = useState(false);
    const [connected, setConnected] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [mediaFile, setMediaFile] = useState(null);
    const [fileKey, setFileKey] = useState(0);
    const [dark, setDark] = useState(false);
    const clientRef = useRef(null);
    const nameRef = useRef(name);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (!joined || !nameRef.current.trim()) return;

        const client = new Client({
            webSocketFactory: () => new SockJS("http://localhost:8080/ws"),
            onConnect: () => {
                setConnected(true);
                client.subscribe("/topic/channel1", (stompMessage) => {
                    const body = JSON.parse(stompMessage.body);
                    setMessages((prev) => [...prev, body]);
                });
                client.publish({
                    destination: "/app/chat",
                    body: JSON.stringify({
                        sender: nameRef.current,
                        content: "joined the chat",
                        type: "JOIN",
                    }),
                });
            },
            onDisconnect: () => setConnected(false),
        });

        client.activate();
        clientRef.current = client;
        return () => client.deactivate();
    }, [joined]);

    const send = async () => {
        if (!clientRef.current?.connected) return;

        if (input.trim()) {
            clientRef.current.publish({
                destination: "/app/chat",
                body: JSON.stringify({
                    sender: nameRef.current,
                    content: input,
                    type: "CHAT",
                }),
            });
            setInput("");
        }

        if (mediaFile) {
            const file = mediaFile;
            setMediaFile(null);
            setFileKey((prev) => prev + 1);

            const isVideo = file.type.startsWith("video/");
            const reader = new FileReader();
            reader.onload = () => {
                clientRef.current.publish({
                    destination: "/app/chat",
                    body: JSON.stringify({
                        sender: nameRef.current,
                        content: reader.result,
                        type: isVideo ? "VIDEO" : "IMAGE",
                    }),
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const getAvatarColor = (senderName) => {
        const colors = ["#16a34a", "#0d9488", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#ca8a04"];
        let hash = 0;
        for (let i = 0; i < senderName.length; i++) hash = senderName.charCodeAt(i) + ((hash << 5) - hash);
        return colors[Math.abs(hash) % colors.length];
    };

    const getInitials = (n) =>
        n.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

    const SunIcon = () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
             style={{ display: "block" }}>
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
    );

    const MoonIcon = () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
             style={{ display: "block" }}>
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
    );

    // ── JOIN ──────────────────────────────────────────
    if (!joined) {
        return (
            <div className={`app-root ${dark ? "dark" : "light"}`}>
                <div className="join-wrapper">
                    <div className="join-card">
                        <div className="join-card-top">
                            <div className="join-brand">
                                <div className="brand-icon">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                                        <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.921 1.408 5.53 3.618 7.26V22l3.305-1.815A10.8 10.8 0 0012 20.486c5.523 0 10-4.144 10-9.243S17.523 2 12 2z"/>
                                    </svg>
                                </div>
                                <span className="brand-name">PogiChat</span>
                            </div>
                            <button className="theme-toggle" onClick={() => setDark(!dark)}>
                                {dark ? <SunIcon /> : <MoonIcon />}
                            </button>
                        </div>

                        <h1 className="join-heading">Welcome back</h1>
                        <p className="join-desc">Enter your name to join the Group Chat.</p>

                        <label className="field-label">Enter name</label>
                        <input
                            className="join-input"
                            value={name}
                            onChange={(e) => { setName(e.target.value); nameRef.current = e.target.value; }}
                            onKeyDown={(e) => e.key === "Enter" && name.trim() && setJoined(true)}
                            placeholder="e.g. Rhayven Pogi"
                            autoFocus
                        />
                        <button className="join-btn" disabled={!name.trim()} onClick={() => setJoined(true)}>
                            Join chat
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── MAIN LAYOUT ───────────────────────────────────
    const chatMessages = messages.filter((m) => m.type !== "JOIN");

    return (
        <div className={`app-root ${dark ? "dark" : "light"}`}>
            <div className="messenger-layout">

                {/* ── LEFT SIDEBAR ── */}
                <aside className="sidebar">
                    <div className="sidebar-top">
                        <div className="sidebar-brand">
                            <div className="brand-icon sm">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                                    <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.921 1.408 5.53 3.618 7.26V22l3.305-1.815A10.8 10.8 0 0012 20.486c5.523 0 10-4.144 10-9.243S17.523 2 12 2z"/>
                                </svg>
                            </div>
                            <span className="brand-name">PogiChat</span>
                        </div>
                        <button className="theme-toggle" onClick={() => setDark(!dark)} title={dark ? "Light mode" : "Dark mode"}>
                            {dark ? <SunIcon /> : <MoonIcon />}
                        </button>
                    </div>

                    <div className="sidebar-profile">
                        <div className="avatar lg" style={{ background: getAvatarColor(name) }}>
                            {getInitials(name)}
                        </div>
                        <div className="sidebar-profile-info">
                            <span className="sidebar-me-name">{name}</span>
                            <span className="sidebar-me-tag">You</span>
                        </div>
                    </div>

                    <div className="sidebar-divider" />
                    <div className="sidebar-section-label">Chats</div>

                    <div className="room-item active">
                        <div className="room-icon">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                <circle cx="9" cy="7" r="4"/>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                            </svg>
                        </div>
                        <div className="room-info">
                            <span className="room-name">Group Chat</span>
                            <span className="room-last">
                                {chatMessages.length > 0
                                    ? `${chatMessages[chatMessages.length - 1].sender}: ${
                                        chatMessages[chatMessages.length - 1].type === "IMAGE"
                                            ? "📷 Image"
                                            : chatMessages[chatMessages.length - 1].type === "VIDEO"
                                            ? "🎥 Video"
                                            : chatMessages[chatMessages.length - 1].content.slice(0, 26) +
                                              (chatMessages[chatMessages.length - 1].content.length > 26 ? "…" : "")
                                      }`
                                    : "No messages yet"}
                            </span>
                        </div>
                        <div className={`status-dot ${connected ? "online" : "offline"}`} />
                    </div>

                    <div className="sidebar-footer">
                        <div className={`conn-badge ${connected ? "conn-online" : "conn-offline"}`}>
                            <span className="conn-dot" />
                            {connected ? "Connected" : "Connecting…"}
                        </div>
                    </div>
                </aside>

                {/* ── CHAT PANEL ── */}
                <main className="chat-panel">

                    {/* Header */}
                    <div className="chat-header">
                        <div className="chat-header-left">
                            <div className="room-avatar">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                    <circle cx="9" cy="7" r="4"/>
                                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                </svg>
                            </div>
                            <div>
                                <div className="chat-header-title">Group Chat</div>
                            </div>
                        </div>
                        <div className="header-actions">
                            <div className={`header-status-pill ${connected ? "pill-online" : "pill-offline"}`}>
                                <span className="pill-dot" />
                                {connected ? "Live" : "Offline"}
                            </div>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="messages-area">
                        {messages.length === 0 && (
                            <div className="empty-state">
                                <div className="empty-icon">
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                    </svg>
                                </div>
                                <p>No messages yet. Say hello!</p>
                            </div>
                        )}

                        {messages.map((m, i) => {
                            if (m.type === "JOIN") {
                                return (
                                    <div key={i} className="system-notice">
                                        <span><strong>{m.sender}</strong> joined the room</span>
                                    </div>
                                );
                            }

                            const isMe = m.sender === nameRef.current;
                            const prevMsg = messages[i - 1];
                            const nextMsg = messages[i + 1];
                            const isFirstInGroup = !prevMsg || prevMsg.sender !== m.sender || prevMsg.type === "JOIN";
                            const isLastInGroup  = !nextMsg || nextMsg.sender !== m.sender || nextMsg.type === "JOIN";

                            return (
                                <div
                                    key={i}
                                    className={`msg-row ${isMe ? "row-me" : "row-them"} ${isLastInGroup ? "last-in-group" : ""}`}
                                >
                                    {!isMe && (
                                        <div className="msg-avatar-slot">
                                            {isLastInGroup ? (
                                                <div className="avatar sm" style={{ background: getAvatarColor(m.sender) }}>
                                                    {getInitials(m.sender)}
                                                </div>
                                            ) : (
                                                <div className="avatar-spacer" />
                                            )}
                                        </div>
                                    )}

                                    <div className="bubble-stack">
                                        {!isMe && isFirstInGroup && (
                                            <span className="bubble-sender-name">{m.sender}</span>
                                        )}
                                        <div className={`bubble ${isMe ? "bubble-me" : "bubble-them"} ${
                                            isFirstInGroup && isLastInGroup ? "bubble-solo" :
                                            isFirstInGroup ? (isMe ? "bubble-me-top" : "bubble-them-top") :
                                            isLastInGroup  ? (isMe ? "bubble-me-bottom" : "bubble-them-bottom") :
                                            "bubble-mid"
                                        }`}>
                                            {m.type === "IMAGE" ? (
                                                <img src={m.content} alt="sent" className="bubble-img" />
                                            ) : m.type === "VIDEO" ? (
                                                <video
                                                    src={m.content}
                                                    controls
                                                    className="bubble-img"
                                                    style={{ maxHeight: "240px" }}
                                                />
                                            ) : (
                                                m.content
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    {/* Media preview */}
                    {mediaFile && (
                        <div className="preview-strip">
                            {mediaFile.type.startsWith("video/") ? (
                                <video
                                    src={URL.createObjectURL(mediaFile)}
                                    className="preview-img"
                                    style={{ maxHeight: "60px" }}
                                    muted
                                />
                            ) : (
                                <img src={URL.createObjectURL(mediaFile)} alt="preview" className="preview-img" />
                            )}
                            <span className="preview-filename">{mediaFile.name}</span>
                            <button className="preview-remove" onClick={() => { setMediaFile(null); setFileKey(p => p + 1); }}>✕</button>
                        </div>
                    )}

                    {/* Input */}
                    <div className="input-bar">
                        <label className="icon-btn" title="Attach image or video">
                            <input
                                key={fileKey}
                                type="file"
                                accept="image/*,video/*"
                                style={{ display: "none" }}
                                onChange={(e) => setMediaFile(e.target.files[0])}
                            />
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2"/>
                                <circle cx="8.5" cy="8.5" r="1.5"/>
                                <polyline points="21 15 16 10 5 21"/>
                            </svg>
                        </label>

                        <input
                            className="msg-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && send()}
                            placeholder="Aa"
                        />

                        <button
                            className={`send-btn ${input.trim() || mediaFile ? "send-active" : ""}`}
                            onClick={send}
                            disabled={!input.trim() && !mediaFile}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13"/>
                                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                            </svg>
                        </button>
                    </div>
                </main>

            </div>
        </div>
    );
}