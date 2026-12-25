"use client";

import { useUserName } from "@/hooks/use-username";
import { client } from "@/lib/client";
import { useMutation } from "@tanstack/react-query";
import {
  IconAlertCircle,
  IconTrash,
  IconUsers,
} from "@tabler/icons-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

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

  const { mutate: createRoom, isPending } = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post();

      if (res.status === 200) {
        router.push(`/room/${res.data?.roomId}`);
      }
    },
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center gap-5">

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
          <label className="flex items-center text-neutral-800">
            Your Identity
          </label>

          <div className="flex items-center gap-3">
            <div className="flex-1 rounded-full border-2 border-neutral-200 bg-neutral-100 p-3 text-sm text-neutral-700">
              {username}
            </div>
          </div>
        </div>

        <button
          onClick={() => createRoom()}
          disabled={isPending}
          className="cursor-pointer rounded-full bg-gradient-to-t from-neutral-500 to-neutral-700 px-3 py-1.5 font-medium text-white text-shadow-sm outline-2 outline-neutral-500 transition duration-300 hover:from-neutral-600 hover:to-neutral-800 hover:outline-neutral-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Creating room..." : "Create secure room"}
        </button>
      </div>
    </main>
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
    <div className="flex items-center gap-3 rounded-2xl border-2 border-neutral-200 bg-neutral-100 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-600">
        {icon}
      </div>

      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-semibold text-neutral-800">
          {title}
        </p>

        <p className="text-xs text-neutral-500">
          {description}
        </p>
      </div>
    </div>
  );
}
