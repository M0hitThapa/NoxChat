"use client";
import { useUserName } from "@/hooks/use-username";
import { client } from "@/lib/client";
import { useMutation } from "@tanstack/react-query";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

// useSearchParams() needs a Suspense boundary so Next can prerender the page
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
  const wasDestroyed = searchParams.get("destroyed") === "true";
  const error = searchParams.get("error");
  const { mutate: createRoom } = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post();
      if (res.status === 200) {
        router.push(`/room/${res.data?.roomId}`);
      }
    },
  });
  return (
    <main className="flex flex-col min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto flex flex-col justify-center gap-5 ">
        {wasDestroyed && (
          <div className="bg-red-950/50 border border-red-900 p-4 text-center">
            <p className="text-red-500 text-sm font-bold">ROOM DESTROYED</p>
            <p className="text-zinc-500 text-xs mt-1">
              All messages were permanently deleted.
            </p>
          </div>
        )}
        {error === "room-not-found" && (
          <div className="bg-red-950/50 border border-red-900 p-4 text-center">
            <p className="text-red-500 text-sm font-bold">ROOM NOT FOUND</p>
            <p className="text-zinc-500 text-xs mt-1">
              This room may have expired or never existed.
            </p>
          </div>
        )}
        {error === "room-full" && (
          <div className="bg-red-950/50 border border-red-900 p-4 text-center">
            <p className="text-red-500 text-sm font-bold">ROOM FULL</p>
            <p className="text-zinc-500 text-xs mt-1">
              This room is at maximum capacity.
            </p>
          </div>
        )}
        <div className="space-y-2">
          <label className="flex items-center text-neutra-800">
            Your Identity
          </label>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-neutral-100 border-2 border-neutral-200 p-3 text-sm text-neutral-700 rounded-full">
              {username}
            </div>
          </div>
        </div>
        <button
          onClick={() => createRoom()}
          className="px-3 disabled:opacity-50 py-1.5 text-white cursor-pointer text-shadow-sm transition duration-300 font-medium rounded-full outline-2 outline-neutral-500 bg-gradient-to-t from-neutral-500 to-neutral-700 hover:from-neutral-600 hover:to-neutral-800 hover:outline-neutral-600"
        >
          create secure room
        </button>
      </div>
    </main>
  );
}
