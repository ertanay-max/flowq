import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics
export const requests = new Counter('http_reqs');
export const failureRate = new Rate('http_failure_rate');
export const responseTime = new Trend('http_response_time');

// Test configuration
export const options = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp-up to 10 users over 1 minute
    { duration: '3m', target: 50 },   // Stay at 50 users for 3 minutes
    { duration: '2m', target: 100 },  // Ramp-up to 100 users over 2 minutes
    { duration: '5m', target: 100 },  // Stay at 100 users for 5 minutes
    { duration: '1m', target: 0 },    // Ramp-down to 0 users over 1 minute
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate should be less than 1%
    http_reqs: ['count>1000'],        // Should generate more than 1000 requests
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
let authToken = '';

// Test data
const testCredentials = {
  email: 'admin@flowq.com',
  password: 'admin123',
};

export function setup() {
  // Authenticate and get token
  const loginResponse = http.post(`${BASE_URL}/auth/login`, JSON.stringify(testCredentials), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginResponse.status === 200 || loginResponse.status === 201) {
    const body = JSON.parse(loginResponse.body);
    return { authToken: body.access_token };
  }

  console.error('Failed to authenticate for load test');
  return { authToken: null };
}

export default function (data) {
  authToken = data.authToken;

  const headers = authToken
    ? { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      }
    : { 'Content-Type': 'application/json' };

  // Test scenarios
  const scenarios = [
    testHealthCheck,
    testInventoryList,
    testInventoryDetails,
    testDashboardData,
  ];

  // Random scenario selection
  const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
  scenario(headers);

  sleep(1);
}

function testHealthCheck(headers) {
  const response = http.get(`${BASE_URL}/health`);
  
  const success = check(response, {
    'Health check status is 200': (r) => r.status === 200,
    'Health check response time < 100ms': (r) => r.timings.duration < 100,
  });

  requests.add(1);
  failureRate.add(!success);
  responseTime.add(response.timings.duration);
}

function testInventoryList(headers) {
  const response = http.get(`${BASE_URL}/api/v1/discovery/inventory`, { headers });
  
  const success = check(response, {
    'Inventory list status is 200': (r) => r.status === 200,
    'Inventory list response time < 500ms': (r) => r.timings.duration < 500,
    'Inventory list has data': (r) => {
      const body = JSON.parse(r.body || '{}');
      return body.data && Array.isArray(body.data);
    },
  });

  requests.add(1);
  failureRate.add(!success);
  responseTime.add(response.timings.duration);
}

function testInventoryDetails(headers) {
  // Test with a known stock code or generate random one
  const stockCode = `TEST${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
  const response = http.get(`${BASE_URL}/api/v1/discovery/inventory/${stockCode}`, { headers });
  
  const success = check(response, {
    'Inventory details response time < 200ms': (r) => r.timings.duration < 200,
    'Inventory details status is 200 or 404': (r) => r.status === 200 || r.status === 404,
  });

  requests.add(1);
  failureRate.add(!success && response.status !== 404);
  responseTime.add(response.timings.duration);
}

function testDashboardData(headers) {
  const response = http.get(`${BASE_URL}/api/v1/discovery/dashboard-stats`, { headers });
  
  const success = check(response, {
    'Dashboard stats status is 200': (r) => r.status === 200,
    'Dashboard stats response time < 300ms': (r) => r.timings.duration < 300,
    'Dashboard stats has data': (r) => {
      const body = JSON.parse(r.body || '{}');
      return body.totalItems !== undefined;
    },
  });

  requests.add(1);
  failureRate.add(!success);
  responseTime.add(response.timings.duration);
}

export function teardown(data) {
  console.log('Load test completed');
}