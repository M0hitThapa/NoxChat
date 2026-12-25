"use client";

import { Attachment } from "@/components/attachment";
import { FilePreview } from "@/components/file-preview";
import { useUserName } from "@/hooks/use-username";
import { client } from "@/lib/client";
import { useRealtime } from "@/lib/realtime-client";
import { useUpload } from "@/lib/upload-hooks";
import {
  IconArrowUp,
  IconCheck,
  IconCopy,
  IconMicrophone,
  IconPaperclip,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { nanoid } from "nanoid";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

function formatTimeRemaining(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = (seconds % 60).toString().padStart(2, "0");

  return hours > 0
    ? `${hours}:${mins.toString().padStart(2, "0")}:${secs}`
    : `${mins}:${secs}`;
}

function Avatar({ own }: { own?: boolean }) {
  return (
    <span
      aria-hidden
      className={`squircle size-5 shrink-0 rounded-[45%] border-2 border-black ${
        own ? "bg-sky" : "bg-blush"
      }`}
    />
  );
}

const iconButton =
  "flex size-7 cursor-pointer items-center justify-center rounded-full text-stone-700 hover:bg-black/10 hover:text-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

const Page = () => {
  const [copy, setCopy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [input, setInput] = useState("");
  const router = useRouter();

  const inputRef = useRef<HTMLTextAreaElement>(null);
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
      // Remove the room's files right away instead of at the next sweep
      fetch("/api/cleanup", { keepalive: true }).catch(() => {});
      router.push("/new?destroyed=true");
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

  const bottomRef = useRef<HTMLDivElement>(null);
  const messageCount = messages?.messages.length;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [messageCount]);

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

  // Picked files wait here, previewed above the input, until they are sent
  const [picked, setPicked] = useState<{ id: string; file: File }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    start: startUpload,
    uploads,
    clear: clearUpload,
    accept,
    constraints,
  } = useUpload({
    // The browser remembers unfinished uploads per URL, so the room must be in
    // it: otherwise re-picking a file here could resume another room's upload.
    endpoint: `/api/upload?roomId=${encodeURIComponent(roomId)}`,
    headers: () => ({ "x-sender": username }),
    onDone: (upload) => {
      clearUpload(upload.id);
      refetch();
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
        router.push("/new?destroyed=true");
      }
    },
  });

  const pickFiles = (files: File[]) => {
    const isRefused = (file: File) =>
      file.type.startsWith("video/") ||
      file.size > (constraints?.maxSize ?? Infinity);

    // The uploader refuses these without storing them and says why
    startUpload({ files: files.filter(isRefused) });
    setPicked((prev) => [
      ...prev,
      ...files
        .filter((file) => !isRefused(file))
        .map((file) => ({ id: nanoid(), file })),
    ]);
    inputRef.current?.focus();
  };

  const canSend = (!!input.trim() || picked.length > 0) && !isPending;

  const submit = () => {
    if (!canSend) return;
    if (picked.length > 0) {
      startUpload({ files: picked.map(({ file }) => file) });
      setPicked([]);
    }
    const text = input.trim();
    if (text) sendMessage({ text });
    inputRef.current?.focus();
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);

    setCopy(true);

    setTimeout(() => {
      setCopy(false);
    }, 2000);
  };

  return (
    <main className="flex h-dvh justify-center p-2 sm:p-6">
      <div className="window flex h-full w-full min-w-0 max-w-3xl flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between border-b-[3px] border-frame px-3 py-2">
          <p className="flex items-center gap-2 font-serif text-sm font-semibold italic">
            Self-destructs in{" "}
            <span
              className={`rounded-md px-2.5 py-1 font-sans not-italic tabular-nums text-stone-100 ${
                timeRemaining !== null && timeRemaining < 60
                  ? "bg-berry"
                  : "bg-leaf"
              }`}
            >
              {timeRemaining !== null
                ? formatTimeRemaining(timeRemaining)
                : "__:__"}
            </span>
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={copyLink}
              aria-label="Copy room link"
              title="Copy room link"
              className={iconButton}
            >
              {copy ? (
                <IconCheck className="size-4 text-leaf" />
              ) : (
                <IconCopy className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => destroyRoom()}
              aria-label="Destroy room"
              title="Destroy room"
              className={`${iconButton} hover:!text-berry`}
            >
              <IconTrash className="size-4" />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col p-3">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 [scrollbar-width:none]">
            {messages?.messages.length === 0 && (
              <p className="flex h-full items-center justify-center text-center font-serif text-base font-semibold italic text-stone-600">
                No messages yet, please start chatting
              </p>
            )}

            {messages?.messages.map((msg) =>
              msg.sender === username ? (
                <div
                  key={msg.id}
                  title={format(msg.timeStamp, "HH:mm")}
                  className="flex min-w-0 items-end justify-end gap-2"
                >
                  {msg.attachment ? (
                    <div className="min-w-0 max-w-[85%]">
                      <Attachment own roomId={roomId} attachment={msg.attachment} />
                    </div>
                  ) : (
                    <p className="min-w-0 max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-xl rounded-br-none border-2 border-black bg-sun px-3 py-1.5 text-sm font-medium">
                      {msg.text}
                    </p>
                  )}
                  <Avatar own />
                </div>
              ) : (
                <div key={msg.id} className="flex min-w-0 items-start gap-2">
                  <Avatar />
                  <div className="min-w-0 max-w-[85%]">
                    {msg.attachment ? (
                      <Attachment roomId={roomId} attachment={msg.attachment} />
                    ) : (
                      <p className="w-fit max-w-full whitespace-pre-wrap wrap-break-word rounded-xl rounded-tl-none border-2 border-black bg-paper px-3 py-1.5 text-sm font-medium">
                        {msg.text}
                      </p>
                    )}
                    <span className="text-xs text-stone-600">
                      {msg.sender} · {format(msg.timeStamp, "HH:mm")}
                    </span>
                  </div>
                </div>
              ),
            )}
            <div ref={bottomRef} />
          </div>

          {(uploads.length > 0 || picked.length > 0) && (
            <ul className="flex shrink-0 gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
              {uploads.map((upload) => (
                <FilePreview
                  key={upload.id}
                  file={upload.file}
                  error={upload.error?.message}
                  onRemove={() => {
                    upload.cancel();
                    clearUpload(upload.id);
                  }}
                />
              ))}
              {picked.map(({ id, file }) => (
                <FilePreview
                  key={id}
                  file={file}
                  onRemove={() =>
                    setPicked((prev) => prev.filter((item) => item.id !== id))
                  }
                />
              ))}
            </ul>
          )}

          <div className="shrink-0 rounded-2xl border-2 border-black bg-paper focus-within:shadow-[3px_3px_0_#111]">
            <textarea
              ref={inputRef}
              aria-label="Message"
              placeholder="Type a message..."
              autoFocus
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  submit();
                }
              }}
              className="block max-h-28 min-h-12 w-full resize-none overflow-y-auto px-3 pt-2.5 pb-1 text-sm text-stone-900 placeholder:text-stone-500 focus:outline-none"
            />

            <div className="flex h-10 items-center justify-between px-2 pb-1">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                hidden
                accept={accept}
                onChange={(e) => {
                  pickFiles(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!username}
                aria-label="Attach file"
                title="Attach an image or document (up to 10 MB)"
                className={iconButton}
              >
                <IconPaperclip className="size-4" />
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled
                  aria-label="Voice message"
                  title="Voice messages coming soon"
                  className={iconButton}
                >
                  <IconMicrophone className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canSend}
                  aria-label="Send message"
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-blush hover:bg-sun disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <IconArrowUp className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Page;
