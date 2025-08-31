export default function UITestPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">UI Test Page</h1>
        
        {/* Test Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                <div className="w-6 h-6 bg-white rounded"></div>
              </div>
              <span className="text-green-600 font-medium">+4.75%</span>
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Total Inventory</h3>
            <p className="text-2xl font-bold text-gray-900">2,847</p>
          </div>

          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600">
                <div className="w-6 h-6 bg-white rounded"></div>
              </div>
              <span className="text-green-600 font-medium">+54.02%</span>
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Total Value</h3>
            <p className="text-2xl font-bold text-gray-900">₺1,250,000</p>
          </div>

          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600">
                <div className="w-6 h-6 bg-white rounded"></div>
              </div>
              <span className="text-red-600 font-medium">-8.5%</span>
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Low Stock Alerts</h3>
            <p className="text-2xl font-bold text-gray-900">23</p>
          </div>

          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600">
                <div className="w-6 h-6 bg-white rounded"></div>
              </div>
              <span className="text-green-600 font-medium">+5.18%</span>
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Categories</h3>
            <p className="text-2xl font-bold text-gray-900">12</p>
          </div>
        </div>

        {/* Test Buttons */}
        <div className="space-x-4 mb-8">
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            Primary Button
          </button>
          <button className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300">
            Secondary Button
          </button>
        </div>

        {/* Test Text Colors */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Text Color Test</h2>
          <p className="text-gray-600 mb-2">This is gray-600 text</p>
          <p className="text-blue-600 mb-2">This is blue-600 text</p>
          <p className="text-green-600 mb-2">This is green-600 text</p>
          <p className="text-red-600">This is red-600 text</p>
        </div>
      </div>
    </div>
  )
}