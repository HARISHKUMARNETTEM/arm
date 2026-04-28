const axios = require('axios');

const tests = [
    { review_text: "broken product",                           rating: 3, product_name: "ARC Bluetooth Speaker",   expected_sentiment: "negative" },
    { review_text: "good product but color faded",             rating: 3, product_name: "Premium Cotton T-Shirt",  expected_sentiment: "mixed"    },
    { review_text: "amazing product absolutely love it",       rating: 5, product_name: "ARC Wireless Earbuds",    expected_sentiment: "positive" },
    { review_text: "item arrived damaged do not buy",          rating: 1, product_name: "Ceramic Coffee Mug",      expected_sentiment: "negative" },
    { review_text: "great quality but packaging was crushed",  rating: 4, product_name: "ARC Smart Watch",         expected_sentiment: "mixed"    },
    { review_text: "worst product ever totally broken",        rating: 1, product_name: "Portable Charger",        expected_sentiment: "negative" },
    { review_text: "perfect fits great love the design",       rating: 5, product_name: "Running Shoes",           expected_sentiment: "positive" },
];

async function runTests() {
    console.log("=== RESEARCH-GRADE NLP TEST BATTERY ===\n");
    let pass = 0;
    for (const t of tests) {
        try {
            const r = await axios.post('http://localhost:5001/generate-review-response', t, { timeout: 60000 });
            const d = r.data;
            const sentOk = d.sentiment === t.expected_sentiment;
            const noFakeGlad = !(d.sentiment === 'negative' && d.response.toLowerCase().includes('glad'));
            const ok = sentOk && noFakeGlad;
            if (ok) pass++;
            console.log(`[${ok ? 'PASS' : 'FAIL'}] Input: "${t.review_text}"`);
            console.log(`       Sentiment: ${d.sentiment} (${d.confidence}) | Expected: ${t.expected_sentiment} | ${sentOk ? 'OK' : 'WRONG SENTIMENT'}`);
            console.log(`       Source: ${d.source_type || 'unknown'} | Time: ${d.inference_time_ms}ms`);
            console.log(`       Response: "${d.response}"`);
            console.log();
        } catch (e) {
            console.log(`[ERROR] ${t.review_text}: ${e.message}`);
        }
    }
    console.log(`\n=== RESULTS: ${pass}/${tests.length} PASSED ===`);
}

runTests();
