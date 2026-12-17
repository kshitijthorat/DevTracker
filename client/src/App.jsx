import { useState, useEffect } from 'react'
import axios from 'axios'

function App() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await axios.get('/api/health')
        setHealth(response.data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
  }, [])

  const database = health ? health.database : 'disconnected'
  const apiStatus = health ? 'Online' : 'Offline'

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-800">DevTrack</h1>
        </div>

        <p className="text-sm text-gray-600 mb-6">
          System Status Landing Page
        </p>

        <div className="space-y-3 mb-8">
          <div className={`flex items-center gap-3 p-3 rounded-lg border ${health ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <span className={`w-3 h-3 rounded-full ${health ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm font-medium text-gray-700">API Status</span>
            <span className={`ml-auto text-sm font-medium ${health ? 'text-green-600' : 'text-red-600'}`}>
              {apiStatus}
            </span>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 bg-gray-50">
            <span className={`w-3 h-3 rounded-full ${database === 'connected' ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm font-medium text-gray-700">MongoDB</span>
            <span className={`ml-auto text-sm font-medium ${database === 'connected' ? 'text-green-600' : 'text-red-600'}`}>
              {database.charAt(0).toUpperCase() + database.slice(1)}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            Unable to reach the API: {error}
          </div>
        )}

        {health && (
          <div className="text-center text-xs text-gray-500">
            Last checked: {new Date(health.timestamp).toLocaleTimeString()}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-4">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App