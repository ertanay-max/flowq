// Test script to verify auth flow
console.log('Testing auth flow...')

// Simulate the login process
const testAuth = async () => {
  console.log('1. Testing backend login...')
  
  try {
    const response = await fetch('http://localhost:3001/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@flowq.com', password: 'password' })
    })
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Backend login successful')
      console.log('✅ Token received:', data.access_token.substring(0, 20) + '...')
      console.log('✅ User data:', data.user.email, data.user.role)
      
      // Test frontend
      console.log('\n2. Testing frontend...')
      const frontendResponse = await fetch('http://localhost:3000/tr/auth/login')
      if (frontendResponse.ok) {
        console.log('✅ Frontend login page accessible')
      }
      
      const dashboardResponse = await fetch('http://localhost:3000/tr/dashboard')
      if (dashboardResponse.ok) {
        console.log('✅ Dashboard page accessible (but will need auth)')
      }
      
    } else {
      console.log('❌ Backend login failed')
    }
  } catch (error) {
    console.log('❌ Connection error:', error.message)
  }
}

testAuth()