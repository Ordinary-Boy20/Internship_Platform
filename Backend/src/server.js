require('dotenv').config();
const  app = require("./app");
const connectionDB = require("./config/db");

// Connect to the database
connectionDB();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});