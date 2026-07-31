"use client"
import { client } from "@/lib/client"
import { useMutation } from "@tanstack/react-query"
import { nanoid } from "nanoid"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"


const ANIMALS = ["wolf", "tiger", "lion", "cheetah", "eagle", "owl"]
const STORAGE_KEY = "chat_username"

const generateUsername = () => {
  const word = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]
  return `anonymous-${word}-${nanoid(5)}`
}


export default function NewPage() {
  const [username, setUsername] = useState("")
  const router = useRouter()

  useEffect(() => {
    const main = () => {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        setUsername(stored)
        return
      }
      const generated = generateUsername()
      localStorage.setItem(STORAGE_KEY, generated)
      setUsername(generated)

    }
main()
  }, [])

  const {mutate:createRoom} = useMutation({
    mutationFn: async () => {
      const res = await client.room.create.post()
      if (res.status === 200) {
        router.push(`/room/${res.data?.roomId}`)
      }
    }
  })
  return (
    <main className="flex flex-col min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto flex flex-col justify-center gap-5 ">
        <div className="space-y-2">
          <label className="flex items-center text-neutra-800">Your Identity</label>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-neutral-100 border-2 border-neutral-200 p-3 text-sm text-neutral-700 rounded-full">
              {username}
            </div>
          </div>
        </div>
        <button onClick={() => createRoom()} className="px-4 py-1.5 disabled:opacity-50 cursor-pointer  bg-linear-to-t from-neutral-900 to-neutral-700 hover:from-neutral-800 hover:to-neutral-600 hover:outline-neutral-700 transition duration-300 text-white rounded-full outline-2 outline-neutral-800">
          create secure room
        </button>

      </div>
    </main>
  )
}
