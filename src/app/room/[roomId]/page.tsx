"use client";

import { useUserName } from "@/hooks/use-username";
import { client } from "@/lib/client";
import { useRealtime } from "@/lib/realtime-client";
import { IconCheck } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

function formatTimeRemaining(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const CopyIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M9 15C9 12.1716 9 10.7574 9.87868 9.87868C10.7574 9 12.1716 9 15 9L16 9C18.8284 9 20.2426 9 21.1213 9.87868C22 10.7574 22 12.1716 22 15V16C22 18.8284 22 20.2426 21.1213 21.1213C20.2426 22 18.8284 22 16 22H15C12.1716 22 10.7574 22 9.87868 21.1213C9 20.2426 9 18.8284 9 16L9 15Z" />
    <path d="M16.9999 9C16.9975 6.04291 16.9528 4.51121 16.092 3.46243C15.9258 3.25989 15.7401 3.07418 15.5376 2.90796C14.4312 2 12.7875 2 9.5 2C6.21252 2 4.56878 2 3.46243 2.90796C3.25989 3.07417 3.07418 3.25989 2.90796 3.46243C2 4.56878 2 6.21252 2 9.5C2 12.7875 2 14.4312 2.90796 15.5376C3.07417 15.7401 3.25989 15.9258 3.46243 16.092C4.51121 16.9528 6.04291 16.9975 9 16.9999" />
  </svg>
);

const DestroyIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M16 15C16 18.866 12.866 22 9 22C5.13401 22 2 18.866 2 15C2 11.134 5.13401 8 9 8C12.866 8 16 11.134 16 15Z" />
    <path d="M12 8.5L11.4685 7.17126C11.3094 6.77352 11.2299 6.57465 11.1227 6.40981C10.8287 5.95761 10.3645 5.64333 9.83543 5.53829C9.64256 5.5 9.42838 5.5 9 5.5C8.57162 5.5 8.35744 5.5 8.16457 5.53829C7.63553 5.64333 7.17133 5.95761 6.87732 6.40981C6.77014 6.57465 6.69059 6.77352 6.5315 7.17126L6 8.5" />
    <path d="M22 7.5L20.5 6M20.5 6L19 4.5M20.5 6L19 7.5M20.5 6L22 4.5" />
    <path d="M17 5.99993C14 5.99993 14.4095 3.43983 11.8598 2.26722C9.61977 1.23706 8.77077 3.40757 9.05199 5" />
  </svg>
);

const ArrowIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12.5 18C12.5 18 18.5 13.5811 18.5 12C18.5 10.4188 12.5 6 12.5 6" />
    <path d="M5.50005 18C5.50005 18 11.5 13.5811 11.5 12C11.5 10.4188 5.5 6 5.5 6" />
  </svg>
);

const ArrowUp = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 5.5V19" />
    <path d="M18 11C18 11 13.5811 5.00001 12 5C10.4188 4.99999 6 11 6 11" />
  </svg>
);

const Page = () => {
  const [copy, setCopy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [input, setInput] = useState("");
  const router = useRouter();

  const inputRef = useRef<HTMLInputElement>(null);
  const { username } = useUserName();

  const params = useParams();
  const roomId = params.roomId as string;

  const { data: ttlData, dataUpdatedAt } = useQuery({
    queryKey: ["ttl", roomId],
    queryFn: async () => {
      const res = await client.room.ttl.get({
        query: { roomId },
      });
      return res.data;
    },
  });

  const timeRemaining =
    ttlData?.ttl === undefined
      ? null
      : Math.max(
          0,
          ttlData.ttl - Math.floor(Math.max(0, now - dataUpdatedAt) / 1000),
        );

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeRemaining === 0) {
      router.push("/?destroyed=true");
    }
  }, [timeRemaining, router]);

  const { data: messages, refetch } = useQuery({
    queryKey: ["messages", roomId],
    queryFn: async () => {
      const res = await client.messages.get({
        query: { roomId },
      });
      return res.data;
    },
  });

  const { mutate: sendMessage, isPending } = useMutation({
    mutationFn: async ({ text }: { text: string }) => {
      await client.messages.post(
        {
          sender: username,
          text,
        },
        {
          query: { roomId },
        },
      );
      setInput("");
    },
  });

  const { mutate: destroyRoom } = useMutation({
    mutationFn: async () => {
      await client.room.delete(null, { query: { roomId } });
    },
  });

  useRealtime({
    channels: [roomId],
    events: ["chat.message", "chat.destroy"],
    onData: ({ event }) => {
      if (event === "chat.message") {
        refetch();
      }
      if (event === "chat.destroy") {
        router.push("/?destroyed=true");
      }
    },
  });

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);

    setCopy(true);

    setTimeout(() => {
      setCopy(false);
    }, 2000);
  };

  return (
    <main className="min-h-screen bg-white">
      <div className="h-screen max-w-4xl mx-auto border-x border-neutral-100 shadow-md flex flex-col">
        {/* Header */}
        <header className="p-3 flex items-center justify-between border-b border-neutral-200/80">
          <div className="flex items-center gap-4">
            {/* Room ID */}
            <div className="flex items-center justify-center gap-2">
              <span className="text-sm text-shadow-2xs text-neutral-800">
                ROOM ID
              </span>

              <span>:</span>

              <div className="flex items-center justify-between gap-2">
                <span className="text-cyan-700 text-md font-normal">
                  {roomId}
                </span>

                <button onClick={copyLink}>
                  {copy ? (
                    <IconCheck className="text-green-600 font-semibold" />
                  ) : (
                    <CopyIcon className="text-neutral-700 hover:text-neutral-400 font-semibold cursor-pointer" />
                  )}
                </button>
              </div>
            </div>

            <div className="bg-neutral-300 h-8 w-px" />

            <div className="flex items-center justify-center gap-2">
              <span className="text-sm text-shadow-2xs text-neutral-800 uppercase">
                Self-Destruct
              </span>

              <span>:</span>

              <span
                className={`text-md font-normal flex items-center gap-2 ${
                  timeRemaining !== null && timeRemaining < 60
                    ? "text-red-500"
                    : "text-blue-500"
                }`}
              >
                {timeRemaining !== null
                  ? formatTimeRemaining(timeRemaining)
                  : "__:__"}
              </span>
            </div>
          </div>

          <button
            onClick={() => destroyRoom()}
            className="px-3 disabled:opacity-50 py-1.5 text-white cursor-pointer flex items-center justify-center gap-1 text-shadow-sm transition duration-300 font-medium rounded-full outline-2 outline-neutral-500 bg-gradient-to-t from-neutral-500 to-neutral-700 hover:from-red-500 hover:to-red-700 hover:outline-red-600"
          >
            <DestroyIcon className="text-neutral-100 font-black size-5" />
            Destroy now
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 scrollbar-thin space-y-4">
          {messages?.messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <p>No messages yet, please start chatting</p>
            </div>
          )}
          {messages?.messages.map((msg) => (
            <div key={msg.id} className="flex flex-col items-start">
              <div className="max-w-[80%] group">
                <div className="flex items-baseline gap-3 mb-1">
                  <span
                    className={`text-xs font-semibold ${msg.sender === username ? "text-green-500" : "text-blue-500"}`}
                  >
                    {msg.sender === username ? "YOU" : msg.sender}
                  </span>
                  <span className="text-sm text-neutral-400">
                    {format(msg.timeStamp, "HH:mm")}
                  </span>
                </div>
                <p className="text-sm text-neutral-600">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative h-16 flex items-center bg-white border-t border-neutral-200/80">
          <span className="pl-4 text-neutral-500 flex items-center">
            <ArrowIcon />
          </span>

          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={input}
            placeholder="Type Message..."
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && input.trim()) {
                sendMessage({ text: input });
                inputRef.current?.focus();
              }
            }}
            className="flex-1 h-full text-lg text-neutral-800 bg-transparent px-3 outline-none"
          />

          <button
            onClick={() => {
              sendMessage({ text: input });
              inputRef.current?.focus();
            }}
            disabled={!input.trim() || isPending}
            className="border-2 border-neutral-600 bg-neutral-700 rounded-full p-2 text-neutral-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:bg-neutral-600 hover:border-neutral-500"
          >
            <ArrowUp />
          </button>
        </div>
      </div>
    </main>
  );
};

export default Page;
