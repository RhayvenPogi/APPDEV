import { useState } from "react";
import Auth from "./Auth";
import Chat from "./Chat";

export default function App() {
    // auth = { token, username, displayName } | null
    const [auth, setAuth] = useState(null);

    if (!auth) {
        return <Auth onAuth={setAuth} />;
    }

    return <Chat auth={auth} onLogout={() => setAuth(null)} />;
}