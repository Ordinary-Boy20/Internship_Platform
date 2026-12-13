const tracks = require("../services/tracks.service");

const send = (res, data, status = 200) => res.status(status).json({ success: true, data });

const getOverview = async (req, res) => send(res, await tracks.overview(req.user._id));
const getModule = async (req, res) => send(res, await tracks.getModule(req.user._id, req.params.track, req.params.module));
const answerItem = async (req, res) => send(res, await tracks.answer(req.user._id, req.body));
const getTables = async (req, res) => send(res, await tracks.tables(req.query.key));
const startTest = async (req, res) => send(res, await tracks.startTest(req.user._id, req.body?.track, req.body?.test), 201);
const getTest = async (req, res) => send(res, await tracks.getTest(req.user._id, req.params.id));
const submitTest = async (req, res) => send(res, await tracks.submitTest(req.user._id, req.params.id, req.body?.answers));

module.exports = { getOverview, getModule, answerItem, getTables, startTest, getTest, submitTest };
