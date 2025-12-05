const HTTP_PORT = process.env.PORT || 8080;

const express = require("express");
const app = express();
app.set("view engine", "ejs");      //ejs
app.set('views', __dirname + '/views') 
app.use(express.urlencoded({ extended: true })); //forms

// setup sessions
const session = require('express-session')
app.use(session({
   secret: "the quick brown fox jumped over the lazy dog 1234567890",  // random string, used for configuring the session
   resave: false,
   saveUninitialized: true
}))

require("dotenv").config()   
const mongoose = require('mongoose')

// TODO: update this section with Vercel specific deployment code
app.use(express.static(__dirname + '/public'))  // css files



// TODO: Put your model and schemas here
const carSchema = new mongoose.Schema({
    model: String,
    imageUrl: String,
    returnDate: { type: String, default: "" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null }
});
const Car = new mongoose.model("cars", carSchema);

const userSchema = new mongoose.Schema({
    email: String,
    password: String,
    car: { type: mongoose.Schema.Types.ObjectId, ref: "cars", default: null }
});
const User = new mongoose.model("users", userSchema);


// TODO: Modify your endpoint logic
app.get("/", async (req, res) => {  
    res.render("login.ejs", { error: null });
})
//login endpoint
app.post("/login", async (req, res) => {
    const user = await User.findOne({ email: req.body.email });

    if (user === null) {
        const newUser = await User.create({
            email: req.body.email,
            password: req.body.password,
            car: null
        });

        req.session.userId = newUser._id;
        return res.redirect("/cars");
    } else {
        if (user.password !== req.body.password) {
            return res.render("login.ejs", { error: "Incorrect password" });
        } else {
            req.session.userId = user._id;
            return res.redirect("/cars");
        }
    }
});

app.get("/logout", async (req,res) => {
    req.session.destroy();
    return res.redirect("/")
})
app.get("/cars", async (req, res) => {  
    if (req.session.userId === undefined) {
        return res.redirect("/"); // user not logged in
    }

    const cars = await Car.find().populate("user");
    const userId = req.session.userId;

    return res.render("cars.ejs", { cars, userId });

})
app.get("/book", async (req,res)=>{
    if (!req.session.userId) {
        return res.redirect("/");
    }

    const carId = req.query.carId;
    if (!carId) {
        return res.redirect("/cars");
    }

    const car = await Car.findById(carId);
    if (!car) {
        return res.redirect("/cars");
    }

    return res.render("bookingForm.ejs", { car });
})

app.post("/book", async (req,res)=>{
    if (!req.session.userId) {
        return res.redirect("/");
    }

    const carId = req.body.carId;
    const returnDate = req.body.returnDate;

    if (!carId || !returnDate) {
        return res.redirect("/cars");
    }

    const car = await Car.findById(carId);
    if (!car || car.user) {
        return res.redirect("/cars");
    }

    await Car.findByIdAndUpdate(carId, {
        user: req.session.userId,
        returnDate: returnDate
    });

    return res.redirect("/cars");
})

app.post("/return", async (req, res) => {
    if (!req.session.userId) {
        return res.redirect("/");
    }

    const carId = req.body.carId;
    if (!carId) {
        return res.redirect("/cars");
    }

    const car = await Car.findById(carId);
    const userId = req.session.userId;

    if (car.user && car.user.toString() === userId.toString()) {
        car.user = null;
        car.returnDate = "";
        await car.save();
    }

    return res.redirect("/cars");
})



async function populateDatabase() {
    const count = await Car.countDocuments();
    if (count === 0) {
        await Car.insertMany([
            { model: "Cadillac CT4", imageUrl: "https://www.cadillaccanada.ca/content/dam/cadillac/na/canada/english/index/sedans/2026/2026-ct4/overview/my25-ct4-mov-feature-story-safety.jpg", returnDate: "" },
            { model: "Chevrolet Camaro", imageUrl: "https://media-r2.carsandbids.com/cdn-cgi/image/width=2080,quality=70/39ba75f9b610a05237adc3ca976891cd48f5832c/photos/KP42k06V-UwwhunWyGt-(edit).jpg?t=171138917463", returnDate: "" },
            { model: "Maserati MC20", imageUrl: "https://tadvantage-ca.cdn-convertus.com/uploads/sites/397/2021/02/Maserati-MC20-2021-1600-02-1536x1114-1.jpg", returnDate: "" },
            { model: "Bugatti Chiron Sport", imageUrl: "https://legendarymotorcar.com/images/Vehicles/2023/7/2019-Bugatti-Chiron-Sport-2655-19.jpg", returnDate: "" },
            { model: "McLaren 720S", imageUrl: "https://cdn.motor1.com/images/mgl/8y2VP/s3/mclaren-720s-by-mclaren-special-operations.jpg", returnDate: "" }
        ]);
        console.log("Cars populated");
    } else {
        console.log("Cars already exist, skipping");
    }
}

async function startServer() {
    try {    
        // TODO: Update this
        await mongoose.connect(process.env.MONGO_URI)

        console.log("SUCCESS connecting to MONGO database")
        console.log("STARTING Express web server")        
        
        app.listen(HTTP_PORT, () => {     
            console.log(`server listening on: http://localhost:${HTTP_PORT}`) 
        })    
    }
    catch (err) {        
        console.log("ERROR: connecting to MONGO database")        
        console.log(err)
        console.log("Please resolve these errors and try again.")
    }
}

populateDatabase();
startServer()



