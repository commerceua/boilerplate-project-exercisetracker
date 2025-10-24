const express = require('express')
const app = express()
const cors = require('cors')
const bodyParser = require('body-parser')
const mongoose = require('mongoose')
require('dotenv').config()

app.use(cors())
app.use(express.static('public'))
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/views/index.html')
});

mongoose.connect(process.env.DB_URI);

const userSchema = new mongoose.Schema({
    username: {type: String, required: true}
});
const User = mongoose.model('User', userSchema);

const exerciseSchema = new mongoose.Schema({
    username: {type: String, required: true},
    description: {type: String, required: true},
    duration: {type: Number, required: true},
    date: {type: Date, default: Date.now}
});
const Exercise = mongoose.model('Exercise', exerciseSchema);

app.use(bodyParser.urlencoded());

app.post('/api/users', async function (req, res) {
    try {
        const user = await new User({
            username: req.body.username
        }).save();

        res.json({
            username: user.username,
            _id: user._id
        });

    } catch (err) {
        console.error(err);
        res.status(500).end();
    }
});

app.get('/api/users', async function (req, res) {
    try {
        const users = await User.find().select({_id: 1, username: 1});

        res.json(users);

    } catch (err) {
        console.error(err);
        res.status(500).end();
    }
});

app.post('/api/users/:_id/exercises', async function (req, res) {
    try {
        const user = await User.findById(req.params._id);

        const exercise = await new Exercise({
            username: user.username,
            description: req.body.description,
            duration: req.body.duration,
            date: req.body.date || undefined
        }).save();

        res.json({
            username: user.username,
            _id: user._id,
            description: exercise.description,
            duration: exercise.duration,
            date: exercise.date
        });

    } catch (err) {
        console.error(err);
        res.status(500).end();
    }
});

app.get('/api/users/:_id/logs', async function (req, res) {
    try {

        const from = req.query.from && !isNaN(new Date(req.query.from).getTime()) ? new Date(req.query.from) : null;
        const to = req.query.to && !isNaN(new Date(req.query.to).getTime()) ? new Date(req.query.to) : null;
        const limit = parseInt(req.query.limit);

        const user = await User.findById(req.params._id);

        const query = {};
        query.username = user.username;
        if (from && to) {
            query.date = {$gte: from, $lte: to};
        } else if (from) {
            query.date = {$gte: from};
        } else if (to) {
            query.date = {$lte: from};
        }

        const exercises = await Exercise.find(query).limit(limit).select({description: 1, duration: 1, date: 1});

        const log = exercises.map(function (ex) {
            return {
                description: ex.description.toString(),
                duration: ex.duration,
                date: ex.date ? ex.date.toDateString() : new Date().toDateString()
            };
        });

        res.json({
            username: user.username,
            _id: user._id,
            count: exercises.length,
            log: log
        });

    } catch (err) {
        console.error(err);
        res.status(500).end();
    }
});

const listener = app.listen(process.env.PORT || 3000, () => {
    console.log('Your app is listening on port ' + listener.address().port)
})
