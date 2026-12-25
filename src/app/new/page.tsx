"use client";

import { useUserName } from "@/hooks/use-username";
import { client } from "@/lib/client";
import {
  DEFAULT_ROOM_TTL_SECONDS,
  MAX_ROOM_TTL_SECONDS,
  MIN_ROOM_TTL_SECONDS,
} from "@/lib/room-ttl";
import { useMutation } from "@tanstack/react-query";
import {
  IconAlertCircle,
  IconTrash,
  IconUsers,
} from "@tabler/icons-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useTransition } from "react";

const PRESETS = [
  { label: "10 min", seconds: 60 * 10 },
  { label: "1 hour", seconds: 60 * 60 },
  { label: "6 hours", seconds: 60 * 60 * 6 },
  { label: "24 hours", seconds: 60 * 60 * 24 },
];

export default function NewPage() {
  return (
    <Suspense>
      <NewRoom />
    </Suspense>
  );
}

function NewRoom() {
  const { username } = useUserName();

  const router = useRouter();
  const searchParams = useSearchParams();

  const wasDestroyed =
    searchParams.get("destroyed") === "true";

  const error = searchParams.get("error");

  const [hours, setHours] = useState(
    String(Math.floor(DEFAULT_ROOM_TTL_SECONDS / 3600)),
  );
  const [minutes, setMinutes] = useState(
    String((DEFAULT_ROOM_TTL_SECONDS % 3600) / 60),
  );

  const ttl = Number(hours) * 3600 + Number(minutes) * 60;
  const isValidTtl =
    Number.isInteger(Number(hours)) &&
    Number.isInteger(Number(minutes)) &&
    Number(hours) >= 0 &&
    Number(minutes) >= 0 &&
    ttl >= MIN_ROOM_TTL_SECONDS &&
    ttl <= MAX_ROOM_TTL_SECONDS;

  const selectPreset = (seconds: number) => {
    setHours(String(Math.floor(seconds / 3600)));
    setMinutes(String((seconds % 3600) / 60));
  };

  // Stays true until the room page is ready to show
  const [isOpening, startOpening] = useTransition();
  const {
    mutate: createRoom,
    isPending: isCreating,
    isError: createFailed,
  } = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post({ ttl });
      if (res.error) throw res.error;
      startOpening(() => router.push(`/room/${res.data.roomId}`));
    },
  });
  const isPending = isCreating || isOpening;

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="window rise w-full max-w-md p-5 sm:p-7">
        <div className="flex w-full flex-col gap-5">
          <h1 className="text-center font-serif text-3xl font-bold italic">
            New room
          </h1>

          {wasDestroyed && (
            <RoomAlert
              icon={<IconTrash size={22} />}
              title="Room destroyed"
              description="All messages were permanently deleted."
            />
          )}

          {error === "room-not-found" && (
            <RoomAlert
              icon={<IconAlertCircle size={22} />}
              title="Room not found"
              description="This room may have expired or never existed."
            />
          )}

          {error === "room-full" && (
            <RoomAlert
              icon={<IconUsers size={22} />}
              title="Room is full"
              description="This room has reached its maximum capacity."
            />
          )}

          <div className="space-y-2">
            <label className="flex items-center text-sm font-bold">
              Your Identity
            </label>

            <div className="flex items-center gap-3">
              <div className="flex-1 rounded-xl border-2 border-black bg-paper p-3 text-sm text-stone-700">
                {username}
              </div>
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-bold">Self-destruct after</legend>

            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.seconds}
                  type="button"
                  onClick={() => selectPreset(preset.seconds)}
                  aria-pressed={ttl === preset.seconds}
                  className={`cursor-pointer rounded-full border-2 border-black py-1.5 text-sm font-semibold transition ${
                    ttl === preset.seconds
                      ? "bg-sky shadow-[2px_2px_0_#111]"
                      : "bg-paper hover:bg-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <DurationInput label="hours" max={24} value={hours} onChange={setHours} />
              <DurationInput label="minutes" max={59} value={minutes} onChange={setMinutes} />
            </div>

            {!isValidTtl && (
              <p className="text-xs font-semibold text-berry">
                Choose a time between 1 minute and 24 hours.
              </p>
            )}
          </fieldset>

          {createFailed && (
            <p role="alert" className="text-xs font-semibold text-berry">
              Room not created. Please try again.
            </p>
          )}

          <button
            onClick={() => createRoom()}
            disabled={isPending || !isValidTtl}
            className="sticker bg-blush px-4 py-2.5 text-sm"
          >
            {isOpening
              ? "Opening room..."
              : isCreating
                ? "Creating room..."
                : "Create secure room"}
          </button>
        </div>
      </div>
    </main>
  );
}

function DurationInput({
  label,
  max,
  value,
  onChange,
}: {
  label: string;
  max: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-1 items-center gap-2 rounded-xl border-2 border-black bg-paper px-4 py-2 text-sm text-stone-600 focus-within:shadow-[3px_3px_0_#111]">
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent text-stone-900 outline-none"
      />
      {label}
    </label>
  );
}

function RoomAlert({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border-2 border-black bg-paper p-4 shadow-[3px_3px_0_#111]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-black bg-sun">
        {icon}
      </div>

      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-semibold">
          {title}
        </p>

        <p className="text-xs text-stone-600">
          {description}
        </p>
      </div>
    </div>
  );
}
