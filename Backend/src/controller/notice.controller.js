const { listNoticesService, createNoticeService, deleteNoticeService } = require("../services/notice.service");

async function listNotices(req, res, next) {
    try {
        const data = await listNoticesService({ category: req.query.category });
        return res.status(200).json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

async function createNotice(req, res, next) {
    try {
        const data = await createNoticeService(req.user, req.body);
        return res.status(201).json({ success: true, message: "Notice published", data });
    } catch (err) {
        next(err);
    }
}

async function deleteNotice(req, res, next) {
    try {
        await deleteNoticeService(req.user, req.params.id);
        return res.status(200).json({ success: true, message: "Notice deleted" });
    } catch (err) {
        next(err);
    }
}

module.exports = { listNotices, createNotice, deleteNotice };
