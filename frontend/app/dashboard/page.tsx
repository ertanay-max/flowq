import { redirect } from 'next/navigation'

export default function Dashboard() {
  // Default locale'a redirect (Turkish)
  redirect('/tr/dashboard')
}