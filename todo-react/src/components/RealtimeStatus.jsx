import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export function RealtimeStatus({ onTasksChanged }) {
  const [status, setStatus] = useState("Подключение…");
  const [online, setOnline] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const socket = io(
      import.meta.env.VITE_SOCKET_URL ||
        new URL(
          import.meta.env.VITE_API_URL || "http://localhost:3000/api",
          window.location.origin,
        ).origin,
      {
        auth: { token: localStorage.getItem("token") },
        autoConnect: false,
      },
    );

    socket.on("connect", () => {
      socket.timeout(5000).emit("tasks:join", (error, reply) => {
        if (!socket.connected) return;

        if (error || !reply?.ok) {
          setStatus("Не удалось войти в комнату задач");
          return;
        }

        setStatus("Синхронизация подключена");
        setOnline(true);
        onTasksChanged();
      });
    });

    socket.on("tasks:changed", ({ action }) => {
      setMessage(action);
      onTasksChanged();
    });

    socket.on("disconnect", () => {
      setOnline(false);
      setStatus("Синхронизация отключена");
    });
    socket.on("connect_error", () => {
      setOnline(false);
      setStatus("Нет связи для синхронизации");
    });

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [onTasksChanged]);

  return (
    <p className="sync-status" role="status">
      <span className={online ? "sync-dot online" : "sync-dot"} aria-hidden="true" />
      {status}
      {message && <span className="sr-only"> · {message}</span>}
    </p>
  );
}
