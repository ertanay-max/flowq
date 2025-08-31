import { redirect } from 'next/navigation'

export default function Home() {
  // Default locale'a yönlendir
  redirect('/tr')
}