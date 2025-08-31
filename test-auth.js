const puppeteer = require('puppeteer')

async function testAuthFlow() {
  let browser
  
  try {
    console.log('🚀 Starting authentication flow test...')
    
    browser = await puppeteer.launch({ 
      headless: false, 
      defaultViewport: { width: 1280, height: 720 },
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    
    const page = await browser.newPage()
    
    // Navigate to login page
    console.log('📝 Navigating to login page...')
    await page.goto('http://localhost:3002/tr/auth/login')
    await page.waitForSelector('input[name="email"]', { timeout: 10000 })
    
    // Fill in login form
    console.log('🔑 Filling login form...')
    await page.type('input[name="email"]', 'admin@flowq.com')
    await page.type('input[name="password"]', 'password')
    
    // Click login button
    console.log('🚪 Clicking login button...')
    await page.click('button[type="submit"]')
    
    // Wait for navigation to dashboard
    console.log('⏳ Waiting for dashboard redirect...')
    await page.waitForNavigation({ timeout: 15000 })
    
    const currentUrl = page.url()
    console.log('🌐 Current URL:', currentUrl)
    
    if (currentUrl.includes('/dashboard')) {
      console.log('✅ SUCCESS: Auth flow works! Redirected to dashboard.')
      
      // Check if token exists in localStorage
      const token = await page.evaluate(() => {
        return localStorage.getItem('auth_token')
      })
      
      if (token) {
        console.log('✅ SUCCESS: Auth token is stored in localStorage!')
        console.log('🎯 Token preview:', token.substring(0, 50) + '...')
      } else {
        console.log('❌ ERROR: No auth token found in localStorage')
      }
      
      // Wait a few seconds to see if there's any redirect loop
      console.log('⏸️ Waiting 5 seconds to check for redirect loops...')
      await page.waitForTimeout(5000)
      
      const finalUrl = page.url()
      if (finalUrl.includes('/dashboard')) {
        console.log('✅ SUCCESS: No redirect loop detected!')
        return true
      } else {
        console.log('❌ ERROR: Redirect loop detected - redirected away from dashboard')
        console.log('🌐 Final URL:', finalUrl)
        return false
      }
      
    } else {
      console.log('❌ ERROR: Failed to redirect to dashboard')
      console.log('🌐 Actual URL:', currentUrl)
      
      // Check for error messages
      const errorElement = await page.$('[class*="error"]')
      if (errorElement) {
        const errorText = await page.evaluate(el => el.textContent, errorElement)
        console.log('💥 Error message:', errorText)
      }
      return false
    }
    
  } catch (error) {
    console.log('💥 TEST FAILED:', error.message)
    return false
  } finally {
    if (browser) {
      console.log('🧹 Closing browser...')
      await browser.close()
    }
  }
}

// Check if puppeteer is available
async function checkPuppeteer() {
  try {
    await puppeteer.launch({ headless: true })
    return true
  } catch (error) {
    console.log('⚠️ Puppeteer not available, will skip automated test')
    console.log('🧭 Please manually test:')
    console.log('   1. Go to http://localhost:3002/tr/auth/login')
    console.log('   2. Login with admin@flowq.com / password')
    console.log('   3. Verify you stay on dashboard (no redirect loop)')
    return false
  }
}

// Run test
checkPuppeteer().then(available => {
  if (available) {
    testAuthFlow().then(success => {
      process.exit(success ? 0 : 1)
    })
  }
})