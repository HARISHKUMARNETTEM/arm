const axios = require('axios');

axios.post('http://localhost:5001/generate-review-response', {
    review_text: "it is a good prduct but color is faded",
    rating: 5,
    product_name: "Premium T-Shirt"
}, {
    timeout: 30000 
}).then(res => {
    console.log("SUCCESS:", res.data);
}).catch(err => {
    if (err.response) {
        console.log("SERVER ERROR:", err.response.status, err.response.data);
    } else {
        console.log("NETWORK ERROR:", err.message);
    }
});
