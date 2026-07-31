"use client"

import { useParams } from "next/navigation"

const Page = () => {
  const params = useParams()
  const roomId = params.roomId as string
  return <main className="bg-neutral-100">
    <div className="bg-neutral-50 h-screen max-w-4xl mx-auto border-x border-neutral-200"></div>

  </main>
}

export default Page
