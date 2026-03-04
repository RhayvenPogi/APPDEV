import { useEffect, useState, useRef } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import "./Chat.css";

const API = "http://localhost:8080";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers (shared internally)
// ─────────────────────────────────────────────────────────────────────────────
function getAvatarColor(name = "") {
    const colors = ["#16a34a", "#0d9488", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#ca8a04"];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

function getInitials(name = "") {
    return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "?";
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

// ─────────────────────────────────────────────────────────────────────────────
// Chat component
// Props:
//   auth      = { token, username, displayName }
//   onLogout  = () => void
// ─────────────────────────────────────────────────────────────────────────────
export default function Chat({ auth, onLogout }) {
    const { token, username, displayName } = auth;

    const [connected, setConnected]           = useState(false);
    const [publicMessages, setPublicMessages] = useState([]);
    const [dmConversations, setDmConversations] = useState({}); // { otherUsername: Message[] }
    const [activeChat, setActiveChat]         = useState("public"); // "public" | username string
    const [input, setInput]                   = useState("");
    const [mediaFile, setMediaFile]           = useState(null);
    const [fileKey, setFileKey]               = useState(0);
    const [dark, setDark]                     = useState(false);
    const [users, setUsers]                   = useState([]);   // all registered users
    const [dmUnread, setDmUnread]             = useState({});   // { username: count }

    const clientRef = useRef(null);
    const bottomRef = useRef(null);

    // Auto-scroll on new messages
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [publicMessages, dmConversations, activeChat]);

    // Load registered users for the DM sidebar list
    useEffect(() => {
        fetch(API + "/auth/users", {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(r => r.json())
            .then(setUsers)
            .catch(() => {});
    }, [token]);

    // Connect WebSocket with JWT in STOMP CONNECT headers
    useEffect(() => {
        const client = new Client({
            webSocketFactory: () => new SockJS(API + "/ws"),
            connectHeaders: {
                Authorization: `Bearer ${token}`, // validated by JwtChannelInterceptor
            },
            onConnect: () => {
                setConnected(true);

                // Public channel — everyone receives these
                client.subscribe("/topic/channel1", frame => {
                    const msg = JSON.parse(frame.body);
                    setPublicMessages(prev => [...prev, msg]);
                });

                // Private queue — only this user receives messages addressed to them
                client.subscribe("/user/queue/messages", frame => {
                    const msg = JSON.parse(frame.body);
                    // other party is whoever is NOT the current user
                    const other = msg.sender === username ? msg.recipient : msg.sender;

                    setDmConversations(prev => ({
                        ...prev,
                        [other]: [...(prev[other] || []), msg],
                    }));

                    // Bump unread count if this conversation isn't currently open
                    setActiveChat(current => {
                        if (current !== other) {
                            setDmUnread(u => ({ ...u, [other]: (u[other] || 0) + 1 }));
                        }
                        return current;
                    });
                });

                // Announce presence to public channel
                client.publish({
                    destination: "/app/chat",
                    body: JSON.stringify({ content: "joined the chat", type: "JOIN" }),
                });
            },
            onDisconnect: () => setConnected(false),
            onStompError: frame => {
                console.error("STOMP error:", frame.headers["message"]);
            },
            reconnectDelay: 5000,
        });

        client.activate();
        clientRef.current = client;
        return () => client.deactivate();
    }, [token, username]);

    // ── Send ─────────────────────────────────────────────────────────────────
    const send = async () => {
        if (!clientRef.current?.connected) return;

        const destination = activeChat === "public" ? "/app/chat" : "/app/private";
        const extra = activeChat === "public" ? {} : { recipient: activeChat };

        if (input.trim()) {
            clientRef.current.publish({
                destination,
                body: JSON.stringify({ content: input, type: "CHAT", ...extra }),
            });
            setInput("");
        }

        if (mediaFile) {
            const file = mediaFile;
            setMediaFile(null);
            setFileKey(k => k + 1);
            const isVideo = file.type.startsWith("video/");
            const reader = new FileReader();
            reader.onload = () => {
                clientRef.current.publish({
                    destination,
                    body: JSON.stringify({
                        content: reader.result,
                        type: isVideo ? "VIDEO" : "IMAGE",
                        ...extra,
                    }),
                });
            };
            reader.readAsDataURL(file);
        }
    };

    // ── Open a DM conversation ────────────────────────────────────────────────
    const openDm = (otherUsername) => {
        setActiveChat(otherUsername);
        setDmUnread(u => ({ ...u, [otherUsername]: 0 }));
        if (!dmConversations[otherUsername]) {
            setDmConversations(prev => ({ ...prev, [otherUsername]: [] }));
        }
    };

    // ── Decide which messages to render ──────────────────────────────────────
    const visibleMessages = activeChat === "public"
        ? publicMessages
        : (dmConversations[activeChat] || []);

    const lastPublic = publicMessages.filter(m => m.type !== "JOIN").at(-1);

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className={`app-root ${dark ? "dark" : "light"}`}>
            <div className="messenger-layout">

                {/* ── SIDEBAR ── */}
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
                        <button className="theme-toggle" onClick={() => setDark(d => !d)}>
                            {dark ? <SunIcon /> : <MoonIcon />}
                        </button>
                    </div>

                    {/* My profile + logout */}
                    <div className="sidebar-profile">
                        <div className="avatar lg" style={{ background: getAvatarColor(username) }}>
                            {getInitials(displayName || username)}
                        </div>
                        <div className="sidebar-profile-info">
                            <span className="sidebar-me-name">{displayName || username}</span>
                        </div>
                        <button className="logout-btn" onClick={onLogout} title="Sign out">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                        </button>
                    </div>

                    <div className="sidebar-divider" />
                    <div className="sidebar-section-label">Chats</div>

                    {/* Public room */}
                    <div
                        className={`room-item ${activeChat === "public" ? "active" : ""}`}
                        onClick={() => setActiveChat("public")}
                    >
                        <div className="room-icon">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                <circle cx="9" cy="7" r="4"/>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                            </svg>
                        </div>
                        <div className="room-info">
                            <span className="room-name">Public Room</span>
                            <span className="room-last">
                                {lastPublic
                                    ? `${lastPublic.sender}: ${
                                        lastPublic.type === "IMAGE" ? "📷 Image" :
                                        lastPublic.type === "VIDEO" ? "🎥 Video" :
                                        lastPublic.content.slice(0, 22)}`
                                    : "No messages yet"}
                            </span>
                        </div>
                        <div className={`status-dot ${connected ? "online" : "offline"}`} />
                    </div>

                    {/* Direct messages */}
                    <div className="sidebar-divider" />
                    <div className="sidebar-section-label">Direct messages</div>

                    {users.filter(u => u.username !== username).map(u => {
                        const lastDm = (dmConversations[u.username] || []).at(-1);
                        const unread = dmUnread[u.username] || 0;
                        return (
                            <div
                                key={u.username}
                                className={`room-item ${activeChat === u.username ? "active" : ""}`}
                                onClick={() => openDm(u.username)}
                            >
                                <div className="avatar sm" style={{ background: getAvatarColor(u.username), flexShrink: 0 }}>
                                    {getInitials(u.displayName)}
                                </div>
                                <div className="room-info">
                                    <span className="room-name">{u.displayName}</span>
                                    <span className="room-last">
                                        {lastDm
                                            ? lastDm.type === "IMAGE" ? "📷 Image"
                                            : lastDm.type === "VIDEO" ? "🎥 Video"
                                            : lastDm.content.slice(0, 22)
                                            : "Start a conversation"}
                                    </span>
                                </div>
                                {unread > 0 && (
                                    <span className="unread-badge">{unread}</span>
                                )}
                            </div>
                        );
                    })}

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
                            {activeChat === "public" ? (
                                <>
                                    <div className="room-avatar">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white"
                                             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                            <circle cx="9" cy="7" r="4"/>
                                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                        </svg>
                                    </div>
                                    <div className="chat-header-title">Public Room</div>
                                </>
                            ) : (
                                <>
                                    <div className="avatar sm" style={{ background: getAvatarColor(activeChat) }}>
                                        {getInitials(users.find(u => u.username === activeChat)?.displayName || activeChat)}
                                    </div>
                                    <div>
                                        <div className="chat-header-title">
                                            {users.find(u => u.username === activeChat)?.displayName || activeChat}
                                        </div>
                                    </div>
                                </>
                            )}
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
                        {visibleMessages.length === 0 && (
                            <div className="empty-state">
                                <div className="empty-icon">
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                    </svg>
                                </div>
                                <p>
                                    {activeChat === "public"
                                        ? "No messages yet. Say hello!"
                                        : `Start a conversation with ${activeChat}`}
                                </p>
                            </div>
                        )}

                        {visibleMessages.map((m, i) => {
                            if (m.type === "JOIN") {
                                return (
                                    <div key={i} className="system-notice">
                                        <span><strong>{m.sender}</strong> joined the room</span>
                                    </div>
                                );
                            }

                            const isMe = m.sender === username;
                            const prev = visibleMessages[i - 1];
                            const next = visibleMessages[i + 1];
                            const isFirst = !prev || prev.sender !== m.sender || prev.type === "JOIN";
                            const isLast  = !next || next.sender !== m.sender || next.type === "JOIN";

                            return (
                                <div key={i} className={`msg-row ${isMe ? "row-me" : "row-them"} ${isLast ? "last-in-group" : ""}`}>
                                    {!isMe && (
                                        <div className="msg-avatar-slot">
                                            {isLast ? (
                                                <div className="avatar sm" style={{ background: getAvatarColor(m.sender) }}>
                                                    {getInitials(users.find(u => u.username === m.sender)?.displayName || m.sender)}
                                                </div>
                                            ) : (
                                                <div className="avatar-spacer" />
                                            )}
                                        </div>
                                    )}

                                    <div className="bubble-stack">
                                        {!isMe && isFirst && (
                                            <span className="bubble-sender-name">
                                                {users.find(u => u.username === m.sender)?.displayName || m.sender}
                                            </span>
                                        )}
                                        <div className={`bubble ${isMe ? "bubble-me" : "bubble-them"} ${
                                            isFirst && isLast  ? "bubble-solo" :
                                            isFirst            ? (isMe ? "bubble-me-top"    : "bubble-them-top") :
                                            isLast             ? (isMe ? "bubble-me-bottom" : "bubble-them-bottom") :
                                            "bubble-mid"
                                        }`}>
                                            {m.type === "IMAGE" ? (
                                                <img src={m.content} alt="sent" className="bubble-img" />
                                            ) : m.type === "VIDEO" ? (
                                                <video src={m.content} controls className="bubble-img" style={{ maxHeight: "240px" }} />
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
                                <video src={URL.createObjectURL(mediaFile)} className="preview-img"
                                       style={{ maxHeight: "60px" }} muted />
                            ) : (
                                <img src={URL.createObjectURL(mediaFile)} alt="preview" className="preview-img" />
                            )}
                            <span className="preview-filename">{mediaFile.name}</span>
                            <button className="preview-remove"
                                    onClick={() => { setMediaFile(null); setFileKey(k => k + 1); }}>✕</button>
                        </div>
                    )}

                    {/* Input bar */}
                    <div className="input-bar">
                        <label className="icon-btn" title="Attach image or video">
                            <input
                                key={fileKey}
                                type="file"
                                accept="image/*,video/*"
                                style={{ display: "none" }}
                                onChange={e => setMediaFile(e.target.files[0])}
                            />
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2"/>
                                <circle cx="8.5" cy="8.5" r="1.5"/>
                                <polyline points="21 15 16 10 5 21"/>
                            </svg>
                        </label>

                        <input
                            className="msg-input"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && send()}
                            placeholder={activeChat === "public" ? "Message everyone…" : `Message @${activeChat}…`}
                        />

                        <button
                            className={`send-btn ${input.trim() || mediaFile ? "send-active" : ""}`}
                            onClick={send}
                            disabled={!input.trim() && !mediaFile}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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