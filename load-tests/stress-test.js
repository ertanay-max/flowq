import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Stress test configuration
export const options = {
  stages: [
    { duration: '2m', target: 100 },   // Ramp-up to 100 users
    { duration: '5m', target: 300 },   // Ramp-up to 300 users
    { duration: '10m', target: 500 },  // Ramp-up to 500 users
    { duration: '5m', target: 1000 },  // Ramp-up to 1000 users (stress)
    { duration: '10m', target: 1000 }, // Stay at 1000 users
    { duration: '5m', target: 0 },     // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(99)<1000'], // 99% of requests should be below 1000ms
    http_req_failed: ['rate<0.05'],    // Error rate should be less than 5%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

export default function () {
  // Stress test focuses on high-volume simple requests
  const response = http.get(`${BASE_URL}/health`);
  
  check(response, {
    'Status is 200': (r) => r.status === 200,
    'Response time under stress < 1000ms': (r) => r.timings.duration < 1000,
  });

  // Minimal sleep for maximum stress
  sleep(0.1);
}