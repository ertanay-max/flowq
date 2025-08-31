export default function TestPage() {
  return (
    <div className="min-h-screen bg-blue-500 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Tailwind Test</h1>
        <p className="text-gray-600">Eğer bu sayfa mavi arka plan ve beyaz kutulu görünüyorsa, Tailwind CSS çalışıyor!</p>
        <div className="mt-4 space-x-2">
          <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Test Button</button>
          <a href="/tr/auth/login" className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 inline-block">Login'e Git</a>
        </div>
      </div>
    </div>
  )
}