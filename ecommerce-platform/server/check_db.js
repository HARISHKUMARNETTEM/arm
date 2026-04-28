const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/ecommerce_churn_db').then(async () => {
    const revs = await mongoose.connection.collection('reviews').find().sort({_id: -1}).limit(5).toArray();
    console.log(JSON.stringify(revs, null, 2));
    process.exit(0);
});
