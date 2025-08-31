#!/bin/bash

# FlowQ Load Testing Script
# Requires k6 to be installed: https://k6.io/docs/getting-started/installation/

set -e

echo "🧪 FlowQ Load Testing Suite"
echo "============================"

# Configuration
BASE_URL=${BASE_URL:-"http://localhost:3001"}
OUTPUT_DIR="./results"

# Create results directory
mkdir -p "$OUTPUT_DIR"

echo "🎯 Target: $BASE_URL"
echo "📊 Results will be saved to: $OUTPUT_DIR"
echo ""

# Check if k6 is installed
if ! command -v k6 &> /dev/null; then
    echo "❌ k6 is not installed. Please install it first:"
    echo "   - macOS: brew install k6"
    echo "   - Ubuntu/Debian: sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69"
    echo "   - Ubuntu/Debian: echo \"deb https://dl.k6.io/deb stable main\" | sudo tee /etc/apt/sources.list.d/k6.list"
    echo "   - Ubuntu/Debian: sudo apt-get update && sudo apt-get install k6"
    echo "   - Or visit: https://k6.io/docs/getting-started/installation/"
    exit 1
fi

# Function to run a test
run_test() {
    local test_name="$1"
    local test_file="$2"
    local description="$3"
    
    echo "🚀 Running: $test_name"
    echo "   $description"
    echo ""
    
    local timestamp=$(date +%Y%m%d-%H%M%S)
    local result_file="$OUTPUT_DIR/${test_name}-${timestamp}"
    
    # Run k6 test with JSON output
    k6 run \
        --out json="${result_file}.json" \
        -e BASE_URL="$BASE_URL" \
        "$test_file" | tee "${result_file}.log"
    
    echo ""
    echo "✅ $test_name completed"
    echo "📄 Results saved to: ${result_file}.json"
    echo "📄 Log saved to: ${result_file}.log"
    echo ""
}

# Health check first
echo "🔍 Checking if service is running..."
if curl -f "$BASE_URL/health" > /dev/null 2>&1; then
    echo "✅ Service is running at $BASE_URL"
else
    echo "❌ Service is not running at $BASE_URL"
    echo "   Please start your FlowQ services first:"
    echo "   docker-compose up -d"
    exit 1
fi

echo ""

# Menu for test selection
echo "Select test to run:"
echo "1) Basic Load Test (Recommended for initial testing)"
echo "2) Stress Test (High load - may impact performance)"
echo "3) Both tests"
echo "4) Quick Health Check"

read -p "Enter your choice (1-4): " choice

case $choice in
    1)
        run_test "basic-load-test" "basic-load-test.js" "Standard load test with gradual user ramp-up"
        ;;
    2)
        echo "⚠️  WARNING: This test will put significant load on your system"
        read -p "Are you sure you want to continue? (y/N): " confirm
        if [[ $confirm =~ ^[Yy]$ ]]; then
            run_test "stress-test" "stress-test.js" "High-load stress test up to 1000 concurrent users"
        else
            echo "Stress test cancelled"
        fi
        ;;
    3)
        run_test "basic-load-test" "basic-load-test.js" "Standard load test with gradual user ramp-up"
        echo "⏳ Waiting 30 seconds before stress test..."
        sleep 30
        echo "⚠️  WARNING: Starting stress test"
        run_test "stress-test" "stress-test.js" "High-load stress test up to 1000 concurrent users"
        ;;
    4)
        echo "🔍 Quick health check..."
        k6 run -e BASE_URL="$BASE_URL" --vus 1 --duration 10s - <<EOF
import http from 'k6/http';
import { check } from 'k6';

export default function () {
  const response = http.get('${BASE_URL}/health');
  check(response, {
    'Status is 200': (r) => r.status === 200,
    'Response time < 100ms': (r) => r.timings.duration < 100,
  });
}
EOF
        ;;
    *)
        echo "Invalid choice. Exiting."
        exit 1
        ;;
esac

echo ""
echo "📈 Test Summary"
echo "==============="
echo "Target URL: $BASE_URL"
echo "Results directory: $OUTPUT_DIR"
echo "Timestamp: $(date)"

# Check if there are any result files
if ls "$OUTPUT_DIR"/*.json >/dev/null 2>&1; then
    echo ""
    echo "📊 Available result files:"
    ls -la "$OUTPUT_DIR"/*.json
    echo ""
    echo "💡 To analyze results, you can:"
    echo "   - View JSON files with k6 web dashboard: k6 run --out web-dashboard results.json"
    echo "   - Use InfluxDB + Grafana for detailed analysis"
    echo "   - Parse JSON with jq: cat results.json | jq '.metrics'"
fi

echo ""
echo "🎉 Load testing completed!"